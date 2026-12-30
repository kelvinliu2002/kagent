#!/usr/bin/env node
import { execSync, spawnSync } from "node:child_process"
import { isMain, loadConfig } from "../checks/lib.mjs"
import { findRepos, readHookInput } from "./lib.mjs"

const MAX_LINES = 60
const TIMEOUT_MS = 540000
const MAX_BUFFER = 256 * 1024 * 1024

function dirty(root) {
  try {
    return execSync("git status --porcelain", { cwd: root, encoding: "utf8", maxBuffer: MAX_BUFFER }).trim() !== ""
  } catch {
    return false
  }
}

export function verify(input) {
  if (input.stop_hook_active) return null
  const { repos } = findRepos(input.cwd || process.cwd())
  const [root] = repos
  if (repos.length !== 1 || !dirty(root)) return null
  let cmd
  try {
    cmd = loadConfig(root).check
  } catch (error) {
    return error.message
  }
  if (!cmd) return null
  const r = spawnSync(cmd, { cwd: root, shell: true, encoding: "utf8", timeout: TIMEOUT_MS, maxBuffer: MAX_BUFFER })
  if (r.status === 0) return null
  const out = `${r.stdout || ""}${r.stderr || ""}`.trim().split("\n").slice(-MAX_LINES).join("\n")
  const why = r.error?.code === "ETIMEDOUT" ? ` (stopped after ${TIMEOUT_MS / 60000} minutes)` : ""
  return `kstack check failed${why}: \`${cmd}\`\n\n${out}\n\nFix these, then finish.`
}

async function main() {
  const message = verify(await readHookInput())
  if (message) {
    process.stderr.write(message + "\n")
    process.exitCode = 2
  }
}

if (isMain(import.meta.url)) {
  main().catch(() => {})
}
