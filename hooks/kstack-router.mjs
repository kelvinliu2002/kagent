#!/usr/bin/env node
import fs from "node:fs"
import os from "node:os"
import path from "node:path"
import { fileURLToPath } from "node:url"
import { OLD_CONFIG, configName, isMain } from "../checks/lib.mjs"

const HERE = path.dirname(fileURLToPath(import.meta.url))
const ROOT = process.env.CLAUDE_PLUGIN_ROOT || path.resolve(HERE, "..")
const DATA = process.env.CLAUDE_PLUGIN_DATA || path.join(os.tmpdir(), "kstack")
const MARKERS = path.join(DATA, "sessions")
const MAX_DESC = 250
const MAX_PRINT_DESC = 110
const MAX_SKILLS = 80
const MARKER_TTL_MS = 7 * 24 * 60 * 60 * 1000

export const REASONS = {
  first: "kstack skill check. This runs once, on the first prompt of the session.",
  compact: "kstack skill check. The context was compacted, so check the current task again.",
  print: "kstack skill check. Do this at the start of each new task.",
}

const OLD_BLOCK = "The kstack-router or kagent-router block in CLAUDE.md or AGENTS.md is from another version. Ignore that block and follow this one.\n\n"
const OLD_NAME = "This repo uses kagent, the old name of kstack. Read `kagent:k-...` as `kstack:k-...`. Its config file is `kagent.json`: use that file where a skill says `kstack.json`.\n\n"

export function parseFrontmatter(text) {
  const m = text.match(/^---\r?\n([\s\S]*?)\r?\n---/)
  if (!m) return null
  const out = {}
  const lines = m[1].split(/\r?\n/)
  for (let i = 0; i < lines.length; i++) {
    const kv = lines[i].match(/^([A-Za-z0-9_-]+):\s*(.*)$/)
    if (!kv) continue
    let value = kv[2].trim()
    if (["", ">", "|", ">-", "|-"].includes(value)) {
      const parts = []
      while (i + 1 < lines.length && /^\s+\S/.test(lines[i + 1])) parts.push(lines[++i].trim())
      value = parts.join(" ")
    }
    out[kv[1]] = value.replace(/^(["'])([\s\S]*)\1$/, "$2")
  }
  return out
}

function shorten(s, max = MAX_DESC) {
  const one = s.replace(/\s+/g, " ").trim()
  return one.length > max ? one.slice(0, max - 1) + "…" : one
}

export function findSkills(dir, prefix) {
  let entries
  try {
    entries = fs.readdirSync(dir, { withFileTypes: true })
  } catch {
    return []
  }
  const skills = []
  for (const e of entries) {
    if (!e.isDirectory() && !e.isSymbolicLink()) continue
    const file = path.join(dir, e.name, "SKILL.md")
    let text
    try {
      text = fs.readFileSync(file, "utf8")
    } catch {
      continue
    }
    const fm = parseFrontmatter(text)
    if (!fm || !fm.description) continue
    if (String(fm["disable-model-invocation"]).toLowerCase() === "true") continue
    const name = fm.name || e.name
    skills.push({ name: prefix ? `${prefix}:${name}` : name, description: shorten(fm.description), file })
  }
  return skills.sort((a, b) => a.name.localeCompare(b.name))
}

export function findInitRoot(cwd) {
  let dir = path.resolve(cwd)
  while (true) {
    if (configName(dir)) return dir
    if (fs.existsSync(path.join(dir, ".git"))) return null
    const parent = path.dirname(dir)
    if (parent === dir) return null
    dir = parent
  }
}

export function collectSkills(root, { personal = true } = {}) {
  const seen = new Set()
  const all = []
  const sources = [
    [path.join(ROOT, "skills"), "kstack"],
    [path.join(root, ".claude", "skills"), ""],
    [path.join(root, ".agents", "skills"), ""],
    ...(personal ? [[path.join(os.homedir(), ".claude", "skills"), ""]] : []),
  ]
  for (const [dir, prefix] of sources) {
    for (const s of findSkills(dir, prefix)) {
      if (seen.has(s.name)) continue
      seen.add(s.name)
      all.push(s)
    }
  }
  return all.slice(0, MAX_SKILLS)
}

function displayPath(file, root) {
  const rel = path.relative(root, file)
  if (!rel.startsWith("..") && !path.isAbsolute(rel)) return rel
  const home = os.homedir()
  return file.startsWith(home + path.sep) ? "~" + file.slice(home.length) : file
}

function printedTag() {
  const { version } = JSON.parse(fs.readFileSync(path.join(ROOT, ".claude-plugin", "plugin.json"), "utf8"))
  return `<kstack-router version="${version}">`
}

export function buildContext(reason, root) {
  const template = fs.readFileSync(path.join(ROOT, "core", "ROUTER.md"), "utf8")
  const core = fs.readFileSync(path.join(ROOT, "core", "CORE.md"), "utf8").trim()
  const list =
    collectSkills(root, { personal: reason !== "print" })
      .map((s) => {
        const own = s.name.includes(":")
        const where = reason === "print" && own ? "" : ` (${displayPath(s.file, root)})`
        const description = reason === "print" && !own ? shorten(s.description, MAX_PRINT_DESC) : s.description
        return `- ${s.name}: ${description}${where}`
      })
      .join("\n") || "- (none in this repo)"
  return template
    .replace("<kstack-router>", (tag) => (reason === "print" ? printedTag() : tag))
    .replace("{{REASON}}", () => REASONS[reason])
    .replace("{{CORE}}", () => core)
    .replace("{{SKILLS}}", () => list)
    .trim()
}

function markerFor(sessionId) {
  return path.join(MARKERS, String(sessionId || "unknown").replace(/[^A-Za-z0-9_-]/g, "_"))
}

function pruneOldMarkers() {
  try {
    const now = Date.now()
    for (const f of fs.readdirSync(MARKERS)) {
      const p = path.join(MARKERS, f)
      if (now - fs.statSync(p).mtimeMs > MARKER_TTL_MS) fs.rmSync(p, { force: true })
    }
  } catch {}
}

function loadedAgentFiles(root) {
  const read = (file) => {
    try {
      return fs.readFileSync(path.join(root, file), "utf8")
    } catch {
      return ""
    }
  }
  const claude = read("CLAUDE.md")
  return /^@(\.\/)?AGENTS\.md\s*$/m.test(claude) ? claude + read("AGENTS.md") : claude
}

export function handle(input) {
  const event = input.hook_event_name
  const root = findInitRoot(input.cwd || process.cwd())
  if (!root) return null
  const loaded = loadedAgentFiles(root)
  if (loaded.includes(printedTag())) return null
  const note = (configName(root) === OLD_CONFIG ? OLD_NAME : "") + (/<(kstack|kagent)-router/.test(loaded) ? OLD_BLOCK : "")
  const marker = markerFor(input.session_id)
  fs.mkdirSync(MARKERS, { recursive: true })

  if (event === "SessionStart") {
    if (input.source === "clear") {
      fs.rmSync(marker, { force: true })
      return null
    }
    if (input.source === "compact") {
      fs.writeFileSync(marker, new Date().toISOString())
      return { event, context: note + buildContext("compact", root) }
    }
    return null
  }

  if (event === "UserPromptSubmit") {
    if (fs.existsSync(marker)) return null
    fs.writeFileSync(marker, new Date().toISOString())
    pruneOldMarkers()
    return { event, context: note + buildContext("first", root) }
  }
  return null
}

async function main() {
  if (process.argv.includes("--print")) {
    process.stdout.write(buildContext("print", path.resolve(process.argv[process.argv.indexOf("--print") + 1] || ".")) + "\n")
    return
  }
  let raw = ""
  for await (const chunk of process.stdin) raw += chunk
  const result = handle(JSON.parse(raw))
  if (result?.context) {
    process.stdout.write(
      JSON.stringify({ hookSpecificOutput: { hookEventName: result.event, additionalContext: result.context } })
    )
  }
}

if (isMain(import.meta.url)) {
  main().catch(() => {}).finally(() => process.exit(0))
}
