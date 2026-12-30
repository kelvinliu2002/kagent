import fs from "node:fs"
import os from "node:os"
import path from "node:path"
import { configName } from "../checks/lib.mjs"

function childRepos(dir) {
  if (process.platform === "darwin" && dir === os.homedir()) return []
  try {
    return fs
      .readdirSync(dir, { withFileTypes: true })
      .filter((entry) => (entry.isDirectory() || entry.isSymbolicLink()) && !entry.name.startsWith("."))
      .map((entry) => path.join(dir, entry.name))
      .filter(configName)
      .sort()
  } catch {
    return []
  }
}

export function findRepos(cwd) {
  const start = path.resolve(cwd)
  for (let dir = start; ; dir = path.dirname(dir)) {
    if (configName(dir)) return { repos: [dir], inside: true }
    if (fs.existsSync(path.join(dir, ".git"))) return { repos: [], inside: false }
    if (dir === path.dirname(dir)) return { repos: childRepos(start), inside: false }
  }
}

export async function readHookInput() {
  process.stdin.setEncoding("utf8")
  let raw = ""
  for await (const chunk of process.stdin) raw += chunk
  return JSON.parse(raw)
}
