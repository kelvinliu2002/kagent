#!/usr/bin/env node
import fs from "node:fs"
import path from "node:path"
import { fileURLToPath } from "node:url"
import { isMain } from "../checks/lib.mjs"
import { REASONS, parseFrontmatter } from "../hooks/kstack-router.mjs"
import { CORE, DESCRIPTION, DISPLAY_NAME, EDITS, LEFT_OUT, ROUTER_APPENDIX } from "./edits.mjs"

const HERE = path.dirname(fileURLToPath(import.meta.url))
const ROOT = path.resolve(HERE, "..")
const read = (...parts) => fs.readFileSync(path.join(ROOT, ...parts), "utf8")

export function applyEdits(name, text, edits) {
  return edits.reduce((out, [from, to]) => {
    const count = typeof from === "string" ? out.split(from).length - 1 : (out.match(new RegExp(from, "g")) || []).length
    if (count !== 1) throw new Error(`${name}: ${count} matches, need 1. Update directory/edits.mjs for: ${from}`)
    return out.replace(from, () => to)
  }, text)
}

function markdownIn(folder) {
  return fs.readdirSync(path.join(ROOT, folder), { recursive: true }).filter((f) => f.endsWith(".md")).sort().map((f) => path.posix.join(folder, f.split(path.sep).join("/")))
}

function buildPlugin() {
  const files = {}
  for (const file of [...markdownIn("skills"), ...markdownIn("agents")]) {
    if (LEFT_OUT.includes(file)) continue
    files[file] = applyEdits(file, read(file), EDITS[file] || [])
  }
  const manifest = JSON.parse(read(".claude-plugin/plugin.json"))
  files[".claude-plugin/plugin.json"] = JSON.stringify({ ...manifest, displayName: DISPLAY_NAME, description: DESCRIPTION }, null, 2) + "\n"
  files[".claude-plugin/icon.png"] = fs.readFileSync(path.join(ROOT, ".claude-plugin/icon.png"))
  files["README.md"] = read("directory/src/kstack/README.md")
  files.LICENSE = read("LICENSE")
  return files
}

export function routerBlock(files) {
  const skills = Object.entries(files)
    .filter(([file]) => file.endsWith("/SKILL.md"))
    .map(([, text]) => parseFrontmatter(text))
    .filter((fm) => String(fm["disable-model-invocation"]).toLowerCase() !== "true")
    .map((fm) => `- kstack:${fm.name}: ${fm.description}`)
  return read("core/ROUTER.md")
    .replace("{{REASON}}", () => REASONS.print)
    .replace("{{CORE}}", () => CORE)
    .replace("{{SKILLS}}", () => skills.join("\n"))
    .trim()
}

export function build() {
  for (const file of [...Object.keys(EDITS), ...LEFT_OUT]) {
    if (!fs.existsSync(path.join(ROOT, file))) throw new Error(`directory/edits.mjs names a missing file: ${file}`)
  }
  const kstack = buildPlugin()
  kstack["skills/k-init/SKILL.md"] += `${ROUTER_APPENDIX}\n\`\`\`text\n${routerBlock(kstack)}\n\`\`\`\n`
  return Object.fromEntries(Object.entries(kstack).map(([file, text]) => [`kstack/${file}`, Buffer.from(text)]))
}

if (isMain(import.meta.url)) {
  const files = build()
  fs.rmSync(path.join(HERE, "kstack"), { recursive: true, force: true })
  for (const [file, data] of Object.entries(files)) {
    fs.mkdirSync(path.dirname(path.join(HERE, file)), { recursive: true })
    fs.writeFileSync(path.join(HERE, file), data)
  }
}
