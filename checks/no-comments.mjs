#!/usr/bin/env node
import fs from "node:fs"
import path from "node:path"
import { addedLines, changedFiles, isMain, loadConfig, matchesAny, parseArgs, report, trackedFiles } from "./lib.mjs"

const SLASH = new Set([".js", ".jsx", ".ts", ".tsx", ".mjs", ".cjs", ".mts", ".cts", ".go", ".rs", ".java", ".kt", ".swift", ".c", ".h", ".cc", ".cpp", ".hpp", ".cs", ".scala", ".dart"])
const JS = new Set([".js", ".jsx", ".ts", ".tsx", ".mjs", ".cjs", ".mts", ".cts"])
const SHELL = new Set([".sh", ".bash", ".zsh"])
const HASH = new Set([".py", ".rb", ...SHELL])

const START = "^(\\/\\/+|\\/\\*+|#+)\\s*"

export const DEFAULT_ALLOW = [
  "^#!",
  START + "eslint-(disable|enable)\\S*\\s.*--\\s*\\S",
  START + "@ts-expect-error\\s+\\S",
  START + "prettier-ignore",
  START + "biome-ignore\\s+\\S+:\\s*\\S",
  START + "((ruff|flake8):\\s*)?noqa:\\s*\\S",
  START + "type:\\s*ignore\\[",
  START + "pyright:\\s*ignore",
  START + "nolint",
  "^\\s*(\\/\\/|#)\\s*why:",
  "^\\s*\\/\\*\\s*why:",
  "^\\/\\/\\/\\s*<reference",
  "^\\/\\/go:",
  "^\\/\\/\\s*\\+build",
  START + "(c8|istanbul|v8) ignore",
  "@jsx",
  "SPDX-License-Identifier",
  "[Cc]opyright",
  "-\\*-\\s*coding",
  "frozen_string_literal",
  "#\\[allow\\(",
]

export const DEFAULT_IGNORE = ["**/node_modules/**", "**/dist/**", "**/build/**", "**/vendor/**", "**/*.min.js", "**/_generated/**", "**/*.generated.*", "**/*.d.ts"]

function regexAllowed(text, i) {
  if (text[i - 1] === "<" || text[i + 1] === ">") return false
  let j = i - 1
  while (j >= 0 && /\s/.test(text[j])) j--
  if (j < 0) return true
  if (/(\+\+|--|[\w$)\]]!)$/.test(text.slice(Math.max(0, j - 1), j + 1))) return false
  if ("(,=:[!&|?{};+-*%<>~^".includes(text[j])) return true
  const word = text.slice(0, j + 1).match(/[A-Za-z_$]+$/)
  return Boolean(word && ["return", "typeof", "case", "in", "of", "delete", "void", "throw", "new", "yield", "await"].includes(word[0]))
}

function skipRegex(text, i) {
  let inClass = false
  for (let k = i + 1; k < text.length; k++) {
    const c = text[k]
    if (c === "\n") return i + 1
    if (c === "\\") k++
    else if (c === "[") inClass = true
    else if (c === "]") inClass = false
    else if (c === "/" && !inClass) return k + 1
  }
  return i + 1
}

export function findComments(text, ext) {
  const out = []
  const slash = SLASH.has(ext)
  let line = 1
  let i = 0
  let quote = null
  const templateDepths = []
  const n = text.length
  while (i < n) {
    const c = text[i]
    if (c === "\n") line++
    if (quote) {
      if (c === "\\" && !(ext === ".go" && quote === "`")) {
        if (text[i + 1] === "\n") line++
        i += 2
        continue
      }
      if (JS.has(ext) && quote === "`" && text.startsWith("${", i)) {
        templateDepths.push(0)
        quote = null
        i += 2
        continue
      }
      if (quote === '"""' || quote === "'''") {
        if (text.startsWith(quote, i)) {
          i += 3
          quote = null
          continue
        }
      } else if (c === quote) quote = null
      else if (c === "\n" && quote !== "`") quote = null
      i++
      continue
    }
    if (templateDepths.length && c === "{") templateDepths[templateDepths.length - 1]++
    if (templateDepths.length && c === "}" && templateDepths[templateDepths.length - 1]-- === 0) {
      templateDepths.pop()
      quote = "`"
      i++
      continue
    }
    if (!slash && (text.startsWith('"""', i) || text.startsWith("'''", i))) {
      quote = text.slice(i, i + 3)
      i += 3
      continue
    }
    if (c === '"' || c === "'" || (slash && c === "`")) {
      if (!(c === "'" && (ext === ".rs") && /[a-z_]/i.test(text[i + 1] || "") && text[i + 2] !== "'")) quote = c
      i++
      continue
    }
    if (JS.has(ext) && c === "/" && text[i + 1] !== "/" && text[i + 1] !== "*" && regexAllowed(text, i)) {
      i = skipRegex(text, i)
      continue
    }
    if (JS.has(ext) && c === "/" && /[a-z]:$/.test(text.slice(Math.max(0, i - 2), i)) && /^\/\/[^\s/]/.test(text.slice(i, i + 3))) {
      i += 2
      continue
    }
    if (slash && c === "/" && text[i + 1] === "/") {
      const end = text.indexOf("\n", i)
      const stop = end === -1 ? n : end
      out.push({ line, text: text.slice(i, stop) })
      i = stop
      continue
    }
    if (slash && c === "/" && text[i + 1] === "*") {
      const end = text.indexOf("*/", i + 2)
      const stop = end === -1 ? n : end + 2
      const body = text.slice(i, stop)
      out.push({ line, text: body })
      line += (body.match(/\n/g) || []).length
      i = stop
      continue
    }
    if (!slash && c === "#" && !(SHELL.has(ext) && /[^\s;]/.test(text[i - 1] || ""))) {
      const end = text.indexOf("\n", i)
      const stop = end === -1 ? n : end
      out.push({ line, text: text.slice(i, stop) })
      i = stop
      continue
    }
    i++
  }
  return out
}

export function isAllowed(comment, patterns) {
  return patterns.some((p) => new RegExp(p).test(comment.text))
}

export function check(root, args) {
  const cfg = loadConfig(root).comments || {}
  const allow = [...DEFAULT_ALLOW, ...(cfg.allow || [])]
  const ignore = [...DEFAULT_IGNORE, ...(cfg.ignore || [])]
  const files = args.files || (args.base ? changedFiles(root, args.base) : trackedFiles(root))
  const problems = []
  for (const file of files) {
    const ext = path.extname(file).toLowerCase()
    if (!SLASH.has(ext) && !HASH.has(ext)) continue
    if (matchesAny(file, ignore)) continue
    let text
    try {
      text = fs.readFileSync(path.join(root, file), "utf8")
    } catch {
      continue
    }
    const added = args.base && !args.files ? addedLines(root, args.base, file) : null
    for (const c of findComments(text, ext)) {
      const span = c.text.split("\n").map((_, k) => c.line + k)
      if (added && !span.some((l) => added.has(l))) continue
      if (isAllowed(c, allow)) continue
      problems.push(`${file}:${c.line}: comment: ${c.text.split("\n")[0].slice(0, 80)}`)
    }
  }
  return problems
}

if (isMain(import.meta.url)) {
  const args = parseArgs(process.argv.slice(2))
  process.exitCode = report(
    "no-comments",
    check(args.root, args),
    "Delete each comment, or make the code say it (a better name, a type, a test). For a constraint the team cannot change, start the comment with \"why:\". Directives such as eslint-disable need a reason after \"--\"."
  )
}
