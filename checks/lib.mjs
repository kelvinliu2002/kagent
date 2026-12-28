import { execFileSync } from "node:child_process"
import fs from "node:fs"
import path from "node:path"
import { fileURLToPath } from "node:url"

const MAX_BUFFER = 256 * 1024 * 1024

export function isMain(url) {
  return Boolean(process.argv[1]) && fs.existsSync(process.argv[1]) && fs.realpathSync(process.argv[1]) === fs.realpathSync(fileURLToPath(url))
}

export const OLD_CONFIG = "kagent.json"

export function configName(root) {
  return ["kstack.json", OLD_CONFIG].find((name) => fs.existsSync(path.join(root, name))) ?? null
}

export function loadConfig(root) {
  const name = configName(root)
  if (!name) return {}
  try {
    return JSON.parse(fs.readFileSync(path.join(root, name), "utf8")) || {}
  } catch (error) {
    throw new Error(`${name} is not valid JSON: ${error.message}`)
  }
}

export function parseArgs(argv) {
  const args = { root: process.cwd(), base: null, files: null }
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === "--root") args.root = path.resolve(argv[++i])
    else if (argv[i] === "--base") args.base = argv[++i]
    else if (argv[i] === "--files") args.files = argv.slice(i + 1)
  }
  return args
}

function git(root, args) {
  return execFileSync("git", ["-c", "core.quotePath=false", ...args], { cwd: root, encoding: "utf8", maxBuffer: MAX_BUFFER, stdio: ["ignore", "pipe", "ignore"] })
    .split("\n")
    .filter(Boolean)
}

export function trackedFiles(root) {
  return git(root, ["ls-files", "--cached", "--others", "--exclude-standard"])
}

function findMergeBase(root, base) {
  try {
    return git(root, ["merge-base", base, "HEAD"])[0]
  } catch {
    process.stderr.write(`Cannot find the base branch "${base}". Fetch it with its full history (git fetch origin ${base}:${base}, or fetch-depth: 0 in CI), or correct "base" in ${configName(root) ?? "kstack.json"}.\n`)
    process.exit(1)
  }
}

export function changedFiles(root, base, filter = "ACMR") {
  const mergeBase = findMergeBase(root, base)
  const committed = git(root, ["diff", "--name-only", ...(filter === "A" ? ["--no-renames"] : []), `--diff-filter=${filter}`, mergeBase])
  const untracked = git(root, ["ls-files", "--others", "--exclude-standard"])
  return [...new Set([...committed, ...untracked])]
}

export function addedLines(root, base, file) {
  if (git(root, ["ls-files", "--", file]).length === 0) return null
  const mergeBase = findMergeBase(root, base)
  const renamed = git(root, ["diff", "-M", "--diff-filter=R", "--name-status", mergeBase]).map((row) => row.split("\t")).find((row) => row[2] === file)
  const paths = renamed ? [renamed[1], file] : [file]
  const lines = new Set()
  for (const row of git(root, ["diff", "--no-ext-diff", "--no-color", "-M", "-U0", mergeBase, "--", ...paths])) {
    const hunk = row.match(/^@@ -\S+ \+(\d+)(?:,(\d+))? @@/)
    if (!hunk) continue
    const start = Number(hunk[1])
    for (let k = 0; k < Number(hunk[2] ?? 1); k++) lines.add(start + k)
  }
  return lines
}

export function globToRegExp(glob) {
  let re = ""
  for (let i = 0; i < glob.length; i++) {
    const c = glob[i]
    if (c === "*" && glob[i + 1] === "*") {
      re += glob[i + 2] === "/" ? "(?:.*/)?" : ".*"
      i += glob[i + 2] === "/" ? 2 : 1
    } else if (c === "*") re += "[^/]*"
    else if (c === "?") re += "[^/]"
    else re += c.replace(/[.+^${}()|[\]\\]/g, "\\$&")
  }
  return new RegExp(`^${re}$`)
}

export function matchesAny(file, globs) {
  return globs.some((g) => globToRegExp(g).test(file))
}

export function report(name, problems, fix) {
  if (problems.length === 0) return 0
  for (const p of problems) process.stderr.write(`${p}\n`)
  process.stderr.write(`\n${name}: ${problems.length} problem(s). ${fix}\n`)
  return 1
}
