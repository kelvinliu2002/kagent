import { test } from "node:test"
import assert from "node:assert/strict"
import { spawnSync } from "node:child_process"
import fs from "node:fs"
import path from "node:path"
import { DEFAULT_ALLOW, findComments, isAllowed } from "../checks/no-comments.mjs"
import { globToRegExp } from "../checks/lib.mjs"
import { ROOT, gitRepo, tempDir } from "./helpers.mjs"

const bad = (src, ext = ".ts") => findComments(src, ext).filter((c) => !isAllowed(c, DEFAULT_ALLOW))

const run = (script, dir, ...args) =>
  spawnSync("node", [path.join(ROOT, "checks", script), "--root", dir, ...args], { encoding: "utf8" })

test("no-comments finds line and block comments", () => {
  assert.equal(bad("const a = 1 // add one\n/* block */\nconst b = 2").length, 2)
})

test("no-comments ignores comment markers inside strings", () => {
  assert.equal(bad('const u = "http://x.com"\nconst t = `/* not */`\nconst r = \'//\'').length, 0)
})

test("no-comments reads nested template strings", () => {
  const src = 'const a = `x ${f({ u: b ? `https://e.com/${id}` : "" })} // y`\n'
  assert.equal(bad(src).length, 0)
  assert.equal(bad(src + "const c = `${a /* in */}` // after").length, 2)
})

test("no-comments skips regex literals but still finds comments after them", () => {
  assert.equal(bad("const r = /(^|\\/)convex\\//.test(x)\nconst d = a / b / c\nconst q = [/\\/\\//] // real").length, 1)
})

test("no-comments reports the right line", () => {
  assert.equal(bad("const a = `\nline\n`\n// here")[0].line, 4)
})

test("no-comments allows directives with reasons and why: comments", () => {
  const src = [
    "#!/usr/bin/env node",
    "// eslint-disable-next-line no-console -- CLI output",
    "// @ts-expect-error upstream type is wrong",
    "// why: the vendor API rejects batches over 50",
    "/// <reference types=\"vite/client\" />",
  ].join("\n")
  assert.equal(bad(src).length, 0)
})

test("no-comments rejects a directive without a reason", () => {
  assert.equal(bad("// eslint-disable-next-line no-console\n// @ts-expect-error").length, 2)
})

test("no-comments handles hash comments and python docstrings", () => {
  assert.equal(bad('"""Module doc."""\nx = "#not"\ny = 1  # add one\n', ".py").length, 1)
})

test("no-comments CLI fails on a comment and passes when clean", () => {
  const { dir } = gitRepo({ "a.ts": "const a = 1 // note\n", "b.ts": "export const b = 2\n" })
  const r = run("no-comments.mjs", dir)
  assert.equal(r.status, 1)
  assert.match(r.stderr, /a\.ts:1: comment/)
  assert.doesNotMatch(r.stderr, /b\.ts/)
  fs.writeFileSync(path.join(dir, "a.ts"), "const a = 1\n")
  assert.equal(run("no-comments.mjs", dir).status, 0)
})

test("no-comments --base checks only changed files", () => {
  const { dir, git } = gitRepo({ "old.ts": "// old\n" })
  git("checkout", "-qb", "feature")
  fs.writeFileSync(path.join(dir, "new.ts"), "export const n = 1\n")
  assert.equal(run("no-comments.mjs", dir, "--base", "main").status, 0)
  fs.writeFileSync(path.join(dir, "new.ts"), "// new\n")
  assert.equal(run("no-comments.mjs", dir, "--base", "main").status, 1)
})

test("no-comments --base ignores old comments in a file that changed", () => {
  const { dir, git } = gitRepo({ "old.ts": "// old\nconst a = 1\n/* old\nblock */\n" })
  git("checkout", "-qb", "feature")
  fs.appendFileSync(path.join(dir, "old.ts"), "const b = 2\n")
  assert.equal(run("no-comments.mjs", dir, "--base", "main").status, 0)
  fs.appendFileSync(path.join(dir, "old.ts"), "const c = 3 // new\n")
  git("commit", "-qam", "change")
  const r = run("no-comments.mjs", dir, "--base", "main")
  assert.equal(r.status, 1)
  assert.match(r.stderr, /old\.ts:6/)
  assert.doesNotMatch(r.stderr, /old\.ts:[13]:/)
})

test("no-comments --base ignores old comments in a renamed file", () => {
  const { dir, git } = gitRepo({ "old.ts": "// old\nconst a = 1\nconst b = 2\nconst c = 3\n" })
  git("checkout", "-qb", "feature")
  git("mv", "old.ts", "moved.ts")
  assert.equal(run("no-comments.mjs", dir, "--base", "main").status, 0)
  fs.appendFileSync(path.join(dir, "moved.ts"), "// new\n")
  const r = run("no-comments.mjs", dir, "--base", "main")
  assert.match(r.stderr, /moved\.ts:5/)
  assert.doesNotMatch(r.stderr, /moved\.ts:1:/)
})

test("a missing base branch gives a clear message", () => {
  const { dir } = gitRepo({ "a.ts": "const a = 1\n" })
  const r = run("no-comments.mjs", dir, "--base", "nosuch")
  assert.equal(r.status, 1)
  assert.match(r.stderr, /Cannot find the base branch "nosuch"/)
})

test("no-comments reads URLs in JSX text and # inside shell expansions", () => {
  assert.equal(bad("const a = <p>See https://example.com now</p>\n", ".tsx").length, 0)
  assert.equal(bad("const a = <p>x</p> // real\n", ".tsx").length, 1)
  assert.equal(bad("const a = <B c={d} /> // real\n", ".tsx").length, 1)
  assert.equal(bad('n=${#arr[@]}\necho $# # real\n', ".sh").length, 1)
})

test("no-comments honours the old config name kagent.json", () => {
  const { dir } = gitRepo({ "gen/x.ts": "// generated\n", "kagent.json": '{"comments":{"ignore":["gen/**"]}}' })
  assert.equal(run("no-comments.mjs", dir).status, 0)
})

test("no-comments honours kstack.json ignore", () => {
  const { dir } = gitRepo({ "gen/x.ts": "// generated\n", "kstack.json": '{"comments":{"ignore":["gen/**"]}}' })
  assert.equal(run("no-comments.mjs", dir).status, 0)
})

test("no-prose fails on a Markdown file outside the allowlist", () => {
  const { dir } = gitRepo({ "README.md": "# x\n", "docs/notes.md": "notes\n" })
  const r = run("no-prose.mjs", dir)
  assert.equal(r.status, 1)
  assert.match(r.stderr, /docs\/notes\.md/)
})

test("no-prose passes for allowlisted files", () => {
  const { dir } = gitRepo({ "README.md": "# x\n", "skills/a/SKILL.md": "x\n", "kstack.json": '{"prose":{"allow":["docs/*.md"]}}', "docs/ok.md": "x\n" })
  assert.equal(run("no-prose.mjs", dir).status, 0)
})

test("no-prose names the config file that the repo has", () => {
  assert.match(run("no-prose.mjs", gitRepo({ "a.md": "x\n", "kagent.json": "{}" }).dir).stderr, /prose\.allow in kagent\.json/)
  assert.match(run("no-prose.mjs", gitRepo({ "a.md": "x\n" }).dir).stderr, /prose\.allow in kstack\.json/)
})

test("no-prose enforces the CLAUDE.md budget", () => {
  const { dir } = gitRepo({ "CLAUDE.md": "x".repeat(5000) })
  assert.match(run("no-prose.mjs", dir).stderr, /CLAUDE\.md: 5000 bytes, budget is 4000/)
})

test("no-prose --base fails only on new files", () => {
  const { dir, git } = gitRepo({ "docs/old.md": "old\n" })
  git("checkout", "-qb", "feature")
  assert.equal(run("no-prose.mjs", dir, "--base", "main").status, 0)
  fs.writeFileSync(path.join(dir, "docs/new.md"), "new\n")
  assert.equal(run("no-prose.mjs", dir, "--base", "main").status, 1)
})

test("the checks find violations in files with non-ASCII names and uppercase extensions", () => {
  const { dir } = gitRepo({ "café.ts": "const a = 1 // note\n", "B.TS": "const b = 1 // note\n", "café.md": "x\n" })
  const r = run("no-comments.mjs", dir)
  assert.match(r.stderr, /café\.ts:1/)
  assert.match(r.stderr, /B\.TS:1/)
  assert.match(run("no-prose.mjs", dir).stderr, /café\.md/)
})

test("a check that runs through a symlink still checks", () => {
  const { dir } = gitRepo({ "a.ts": "const a = 1 // note\n" })
  const link = path.join(tempDir(), "kstack")
  fs.symlinkSync(ROOT, link)
  const r = spawnSync("node", [path.join(link, "checks", "no-comments.mjs"), "--root", dir], { encoding: "utf8" })
  assert.equal(r.status, 1)
})

test("no-comments allows a directive only at the start of the comment", () => {
  assert.equal(bad("const copyright = 1 // add one\nimport nolint from 'n' // add one\n// this prettier-ignore thing is chat").length, 3)
  assert.equal(bad("// prettier-ignore\nconst a = 1\n/* c8 ignore next */").length, 0)
  assert.equal(bad("x = 1  # noqa\n", ".py").length, 1)
  assert.equal(bad("x = 1  # noqa: E501\n", ".py").length, 0)
  assert.equal(bad("# ruff: noqa: E501\n# flake8: noqa: E501\n", ".py").length, 0)
})

test("no-comments reads a division after ++ and after a non-null assertion", () => {
  assert.equal(bad("const x = i++ / 2 // add one\nconst y = a! / 2 // add one\nconst z = !/x/.test(y)").length, 2)
})

test("no-prose --base fails on a file moved out of an allowed folder", () => {
  const { dir, git } = gitRepo({ "docs/agents/a.md": "text\n" })
  git("checkout", "-qb", "feature")
  git("mv", "docs/agents/a.md", "notes.md")
  git("commit", "-qm", "move")
  assert.equal(run("no-prose.mjs", dir, "--base", "main").status, 1)
})

test("no-comments --base reads a diff larger than 1 MB", () => {
  const { dir, git } = gitRepo({ "a.ts": "export {}\n" })
  git("checkout", "-qb", "feature")
  fs.writeFileSync(path.join(dir, "big.ts"), "export const abcdefghijklmnop = 1\n".repeat(60000))
  git("add", "-A")
  assert.equal(run("no-comments.mjs", dir, "--base", "main").status, 0)
})

test("glob matching", () => {
  assert.ok(globToRegExp("**/SKILL.md").test("SKILL.md"))
  assert.ok(globToRegExp("**/SKILL.md").test("a/b/SKILL.md"))
  assert.ok(globToRegExp("docs/*.md").test("docs/a.md"))
  assert.ok(!globToRegExp("docs/*.md").test("docs/x/a.md"))
})
