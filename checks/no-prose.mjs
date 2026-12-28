#!/usr/bin/env node
import fs from "node:fs"
import path from "node:path"
import { changedFiles, configName, isMain, loadConfig, matchesAny, parseArgs, report, trackedFiles } from "./lib.mjs"

export const DEFAULT_ALLOW = ["README.md", "CLAUDE.md", "AGENTS.md", "LICENSE.md", "CHANGELOG.md", "**/SKILL.md", ".claude/**", ".agents/**", ".github/**", "docs/agents/**"]
export const DEFAULT_BUDGET = { "CLAUDE.md": 4000, "AGENTS.md": 4000 }

export function check(root, args) {
  const cfg = loadConfig(root).prose || {}
  const allow = [...DEFAULT_ALLOW, ...(cfg.allow || [])]
  const budget = { ...DEFAULT_BUDGET, ...(cfg.budget || {}) }
  const files = args.files || (args.base ? changedFiles(root, args.base, "A") : trackedFiles(root))
  const problems = []
  for (const file of files) {
    if (!/\.mdx?$/i.test(file)) continue
    if (!matchesAny(file, allow)) problems.push(`${file}: Markdown file not on the prose allowlist`)
  }
  for (const [file, max] of Object.entries(budget)) {
    let size
    try {
      size = fs.statSync(path.join(root, file)).size
    } catch {
      continue
    }
    if (size > max) problems.push(`${file}: ${size} bytes, budget is ${max}`)
  }
  return problems
}

if (isMain(import.meta.url)) {
  const args = parseArgs(process.argv.slice(2))
  process.exitCode = report(
    "no-prose",
    check(args.root, args),
    `Turn each rule into a check (type, lint, test) and delete the text. Keep only judgment calls, in the rule table. To keep a file on purpose, add its path to prose.allow in ${configName(args.root) ?? "kstack.json"}.`
  )
}
