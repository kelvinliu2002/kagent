#!/usr/bin/env node
import fs from "node:fs"
import os from "node:os"
import path from "node:path"
import { fileURLToPath } from "node:url"
import { OLD_CONFIG, configName, isMain } from "../checks/lib.mjs"
import { findRepos, readHookInput } from "./lib.mjs"

const HERE = path.dirname(fileURLToPath(import.meta.url))
const ROOT = process.env.CLAUDE_PLUGIN_ROOT || path.resolve(HERE, "..")
const DATA = process.env.CLAUDE_PLUGIN_DATA || path.join(os.tmpdir(), "kstack")
const MARKERS = path.join(DATA, "sessions")
const MAX_DESC = 250
const MAX_PRINT_DESC = 110
const MAX_TEXT = 9000
const LENGTHS = [
  { repo: MAX_DESC, personal: MAX_DESC },
  { repo: MAX_DESC, personal: 0 },
  { repo: MAX_PRINT_DESC, personal: 0 },
  { repo: 50, personal: 0 },
  { repo: 0, personal: 0 },
]
const MAX_REPOS = 12
const MARKER_TTL_MS = 7 * 24 * 60 * 60 * 1000

export const REASONS = {
  first: "kstack skill check. This runs once, on the first prompt of the session.",
  compact: "kstack skill check. The context was compacted, so check the current task again.",
  print: "kstack skill check. Do this at the start of each new task.",
}

const OLD_BLOCK = "The kstack-router or kagent-router block in CLAUDE.md or AGENTS.md is from another version. Ignore that block and follow this one.\n\n"
const OLD_NAME = "kagent is the old name of kstack. Read `kagent:k-...` as `kstack:k-...`. If a repo has `kagent.json`, use that file where a skill says `kstack.json`.\n\n"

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

function findSkills(dir) {
  let entries
  try {
    entries = fs.readdirSync(dir, { withFileTypes: true })
  } catch {
    return []
  }
  const skills = []
  for (const e of entries) {
    if (!e.isDirectory() && !e.isSymbolicLink()) continue
    let text
    try {
      text = fs.readFileSync(path.join(dir, e.name, "SKILL.md"), "utf8")
    } catch {
      continue
    }
    const fm = parseFrontmatter(text)
    if (!fm || !fm.description) continue
    if (String(fm["disable-model-invocation"]).toLowerCase() === "true") continue
    skills.push({ name: fm.name || e.name, folder: e.name, description: fm.description })
  }
  return skills.sort((a, b) => a.name.localeCompare(b.name))
}

function skillGroups(repo, { personal }) {
  const seen = new Set()
  return [
    ...(repo ? [".claude", ".agents"].map((folder) => ({ kind: "repo", dir: path.join(repo, folder, "skills") })) : []),
    ...(personal ? [{ kind: "personal", dir: path.join(os.homedir(), ".claude", "skills") }] : []),
  ].map((group) => ({ ...group, skills: findSkills(group.dir).filter(({ name }) => !seen.has(name) && seen.add(name)) }))
}

function displayPath(file, base) {
  const rel = path.relative(base, file)
  if (!rel.startsWith("..") && !path.isAbsolute(rel)) return rel
  const home = os.homedir()
  return file.startsWith(home + path.sep) ? "~" + file.slice(home.length) : file
}

function printedTag() {
  const { version } = JSON.parse(fs.readFileSync(path.join(ROOT, ".claude-plugin", "plugin.json"), "utf8"))
  return `<kstack-router version="${version}">`
}

function skillList({ dir, skills }, base, max) {
  const lines = skills.map(({ name, folder, description }) => {
    const where = folder === name ? "" : ` (folder ${folder})`
    return `- ${name}${where}${max ? `: ${shorten(description, max)}` : ""}`
  })
  return [`In \`${displayPath(dir, base)}/<name>/SKILL.md\`:`, ...lines].join("\n")
}

function fitLists(groups, base, room, longest) {
  for (const max of LENGTHS.filter(({ repo }) => repo <= longest)) {
    const text = groups.map((group) => `\n\n${skillList(group, base, max[group.kind])}`).join("")
    if (text.length <= room) return text
  }
  const text = groups.map(({ dir }) => `\n\nMore skills are in \`${displayPath(dir, base)}\`. List that folder and read the descriptions.`).join("")
  return text.length <= room ? text : ""
}

function reposNote(repos, base) {
  const names = repos.slice(0, MAX_REPOS).map((repo) => `\`${displayPath(repo, base)}\``)
  const more = repos.length > MAX_REPOS ? ` and ${repos.length - MAX_REPOS} more` : ""
  return `\n\nThe kstack repos in this folder: ${names.join(", ")}${more}. Before you work in one, read its \`AGENTS.md\` or \`CLAUDE.md\`, its config file and the skill descriptions in its \`.claude/skills/\` and \`.agents/skills/\`. No check runs by itself here, so run the \`check\` command of each repo that you change.`
}

export function buildContext(reason, repos, { cwd = repos[0], inside = true, note = "" } = {}) {
  const printed = reason === "print"
  const read = (file) => fs.readFileSync(path.join(ROOT, "core", file), "utf8")
  const own = findSkills(path.join(ROOT, "skills")).map((s) => `- kstack:${s.name}: ${shorten(s.description)}`)
  const where = printed ? "" : `In \`${displayPath(path.join(ROOT, "skills"), cwd)}/<name>/SKILL.md\`, without \`kstack:\`:\n`
  const render = (more) =>
    note +
    read("ROUTER.md")
      .replace("<kstack-router>", (tag) => (printed ? printedTag() : tag))
      .replace("{{REASON}}", () => REASONS[reason])
      .replace("{{CORE}}", () => read("CORE.md").trim())
      .replace("{{SKILLS}}", () => where + own.join("\n") + more)
      .trim()
  const about = inside ? "" : reposNote(repos, cwd)
  const groups = skillGroups(repos.length > 1 ? null : repos[0], { personal: !printed }).filter(({ skills }) => skills.length)
  return render(about + fitLists(groups, cwd, MAX_TEXT - render(about).length, printed ? MAX_PRINT_DESC : MAX_DESC))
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

function handle(input) {
  const event = input.hook_event_name
  const cwd = path.resolve(input.cwd || process.cwd())
  const { repos, inside } = findRepos(cwd)
  if (!repos.length) return null
  const tag = printedTag()
  const loaded = repos.map(loadedAgentFiles)
  if (inside && loaded[0].includes(tag)) return null
  const stale = loaded.some((text) => /<(kstack|kagent)-router/.test(text) && !text.includes(tag))
  const note = (repos.some((repo) => configName(repo) === OLD_CONFIG) ? OLD_NAME : "") + (stale ? OLD_BLOCK : "")
  const marker = markerFor(input.session_id)
  fs.mkdirSync(MARKERS, { recursive: true })

  if (event === "SessionStart") {
    if (input.source === "clear") {
      fs.rmSync(marker, { force: true })
      return null
    }
    if (input.source === "compact") {
      fs.writeFileSync(marker, new Date().toISOString())
      return { event, context: buildContext("compact", repos, { cwd, inside, note }) }
    }
    return null
  }

  if (event === "UserPromptSubmit") {
    if (fs.existsSync(marker)) return null
    fs.writeFileSync(marker, new Date().toISOString())
    pruneOldMarkers()
    return { event, context: buildContext("first", repos, { cwd, inside, note }) }
  }
  return null
}

async function main() {
  if (process.argv.includes("--print")) {
    process.stdout.write(buildContext("print", [path.resolve(process.argv[process.argv.indexOf("--print") + 1] || ".")]) + "\n")
    return
  }
  const result = handle(await readHookInput())
  if (result?.context) {
    process.stdout.write(
      JSON.stringify({ hookSpecificOutput: { hookEventName: result.event, additionalContext: result.context } })
    )
  }
}

if (isMain(import.meta.url)) {
  main().catch(() => {}).finally(() => process.exit(0))
}
