import { execFileSync } from "node:child_process"
import fs from "node:fs"
import os from "node:os"
import path from "node:path"
import { fileURLToPath } from "node:url"

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..")

const made = []
process.on("exit", () => made.forEach((dir) => fs.rmSync(dir, { recursive: true, force: true })))

export function tempDir() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "kstack-test-"))
  made.push(dir)
  return dir
}

export function writeFiles(dir, files) {
  for (const [file, text] of Object.entries(files)) {
    fs.mkdirSync(path.dirname(path.join(dir, file)), { recursive: true })
    fs.writeFileSync(path.join(dir, file), text)
  }
}

export function gitRepo(files) {
  const dir = tempDir()
  const git = (...args) => execFileSync("git", args, { cwd: dir, stdio: "ignore" })
  git("init", "-q", "-b", "main")
  git("config", "user.email", "t@example.com")
  git("config", "user.name", "t")
  writeFiles(dir, files)
  git("add", "-A")
  git("commit", "-qm", "init", "--allow-empty")
  return { dir, git }
}
