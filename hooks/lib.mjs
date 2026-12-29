import fs from "node:fs"
import path from "node:path"
import { configName } from "../checks/lib.mjs"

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

export async function readHookInput() {
  process.stdin.setEncoding("utf8")
  let raw = ""
  for await (const chunk of process.stdin) raw += chunk
  return JSON.parse(raw)
}
