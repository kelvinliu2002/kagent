#!/usr/bin/env node
import fs from "node:fs"
import os from "node:os"
import path from "node:path"
import { fileURLToPath } from "node:url"

const DATA = process.env.CLAUDE_PLUGIN_DATA || path.join(os.tmpdir(), "kagent-convex")

const GUIDANCE = [
  "Convex edit. Before you write:",
  "1. Read convex/_generated/ai/guidelines.md once per session if it exists. Its rules win over what you remember about Convex.",
  "2. Schema change or backfill: use k-convex-migrations.",
  "3. For other Convex work, use the get-convex/agent-skills skills if installed.",
].join("\n")

export function guidance(input) {
  const file = input.tool_input?.file_path || input.tool_input?.notebook_path || ""
  const rel = path.relative(input.cwd || process.cwd(), file)
  if (!/(^|\/)convex\//.test(rel) || /_generated\//.test(rel)) return null
  const marker = path.join(DATA, String(input.session_id || "unknown").replace(/[^A-Za-z0-9_-]/g, "_"))
  if (fs.existsSync(marker)) return null
  fs.mkdirSync(DATA, { recursive: true })
  fs.writeFileSync(marker, "1")
  return GUIDANCE
}

async function main() {
  let raw = ""
  for await (const chunk of process.stdin) raw += chunk
  const text = guidance(JSON.parse(raw))
  if (text) {
    process.stdout.write(JSON.stringify({ hookSpecificOutput: { hookEventName: "PreToolUse", additionalContext: text } }))
  }
}

if (process.argv[1] && fs.realpathSync(fileURLToPath(import.meta.url)) === fs.realpathSync(process.argv[1])) {
  main().catch(() => {}).finally(() => process.exit(0))
}
