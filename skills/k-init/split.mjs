#!/usr/bin/env node
import fs from "node:fs"
import path from "node:path"
import { isMain } from "../../checks/lib.mjs"

function marksToolBlock(line, lines) {
  const name = line.match(/^<!--\s*([^\s>]+)/)?.[1]
  if (!name) return false
  if (/(^|[^a-z])(start|begin|end)([^a-z]|$)/i.test(line) || name.startsWith("/")) return true
  return lines.indexOf(line) !== lines.lastIndexOf(line) || lines.some((l) => l.match(/^<!--\s*\/([^\s>]+)/)?.[1] === name)
}

function checkTargets(files) {
  const seen = new Set()
  for (const file of files) {
    const rel = path.relative(".", file)
    if (!rel || rel.startsWith("..") || path.isAbsolute(rel)) throw new Error(`outside the repo: ${file}`)
    const key = rel.normalize("NFC").toLowerCase()
    if (seen.has(key)) throw new Error(`two plan entries name the same file: ${file}`)
    seen.add(key)
  }
}

function headings(lines) {
  const out = []
  let fence = null
  lines.forEach((line, i) => {
    const mark = line.match(/^\s*(`{3,}|~{3,})/)?.[1]
    if (fence) {
      if (mark && mark[0] === fence[0] && mark.length >= fence.length && line.trim() === mark) fence = null
      return
    }
    if (mark) fence = mark
    else if (/^#{1,6}\s/.test(line)) out.push({ i, level: line.match(/^#+/)[0].length, text: line.trim() })
    else if (marksToolBlock(line, lines)) out.push({ i, level: 0, text: "" })
  })
  return out
}

export function split(text, plan) {
  const lines = text.split("\n")
  const marks = headings(lines)
  const owner = new Array(lines.length).fill(null)
  for (const [file, sections] of Object.entries(plan)) {
    for (const name of sections) {
      const found = marks.filter((m) => m.level > 0 && m.text === name.trim())
      if (found.length !== 1) throw new Error(`"${name}": ${found.length} headings match, need 1`)
      const end = marks.find((m) => m.i > found[0].i && m.level <= found[0].level)?.i ?? lines.length
      for (let i = found[0].i; i < end; i++) {
        if (owner[i]) throw new Error(`"${name}" is already in ${owner[i]}`)
        owner[i] = file
      }
    }
  }
  const pick = (file) => lines.filter((_, i) => owner[i] === file).join("\n")
  return {
    rest: pick(null),
    files: Object.fromEntries(Object.keys(plan).map((file) => [file, pick(file).trimEnd() + "\n"])),
  }
}

export function missingLines(original, parts) {
  const left = new Map()
  for (const line of parts.join("\n").split("\n")) left.set(line.trim(), (left.get(line.trim()) || 0) + 1)
  return original.split("\n").filter((raw) => {
    const line = raw.trim()
    if (!line) return false
    const n = left.get(line) || 0
    left.set(line, n - 1)
    return n < 1
  })
}

function main([mode, source, ...files]) {
  const read = (file) => fs.readFileSync(file, "utf8")
  if (mode === "check" && files.length) {
    const missing = missingLines(read(source), files.map(read))
    console.log(missing.length ? `Not word for word in the new files:\n${missing.join("\n")}` : "All lines are present.")
    return missing.length ? 1 : 0
  }
  if (mode !== "move" || !source) {
    console.error('Usage: split.mjs move <file> < plan.json   plan: {"docs/agents/billing.md": ["## Billing"]}\n       split.mjs check <original> <new files...>')
    return 2
  }
  const result = split(read(source), JSON.parse(fs.readFileSync(0, "utf8")))
  checkTargets(Object.keys(result.files))
  const taken = Object.keys(result.files).filter((file) => fs.existsSync(file))
  if (taken.length) throw new Error(`already exists: ${taken.join(", ")}`)
  for (const [file, body] of Object.entries(result.files)) {
    fs.mkdirSync(path.dirname(file), { recursive: true })
    fs.writeFileSync(file, `Part of \`AGENTS.md\`. Paths start at the repo root.\n\n${body}`, { flag: "wx" })
    console.log(`${file}: ${Buffer.byteLength(body)} bytes`)
  }
  fs.writeFileSync(source, result.rest)
  console.log(`${source}: ${Buffer.byteLength(result.rest)} bytes left`)
  return 0
}

if (isMain(import.meta.url)) {
  try {
    process.exitCode = main(process.argv.slice(2))
  } catch (error) {
    console.error(error.message)
    process.exitCode = 1
  }
}
