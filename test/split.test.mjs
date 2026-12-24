import assert from "node:assert/strict"
import { spawnSync } from "node:child_process"
import fs from "node:fs"
import os from "node:os"
import path from "node:path"
import { test } from "node:test"
import { fileURLToPath } from "node:url"
import { missingLines, split } from "../skills/k-init/split.mjs"

const SCRIPT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../skills/k-init/split.mjs")
const DOC = [
  "# Guide", "", "Intro.", "", "## Billing", "- Never X", "", "### Rules", "- Seats", "",
  "## Commands", "```bash", "# not a heading", "run", "```", "",
  "## Logs", "- No PII", "", "<!-- BEGIN:tool -->", "## Tool", "keep", "<!-- END:tool -->", "",
].join("\n")

test("moves a section with its subsections, word for word", () => {
  const { rest, files } = split(DOC, { "docs/agents/billing.md": ["## Billing"], "docs/agents/logs.md": ["## Logs"] })
  assert.equal(files["docs/agents/billing.md"], "## Billing\n- Never X\n\n### Rules\n- Seats\n")
  assert.equal(files["docs/agents/logs.md"], "## Logs\n- No PII\n")
  assert.match(rest, /# not a heading\nrun/)
  assert.match(rest, /<!-- BEGIN:tool -->\n## Tool\nkeep\n<!-- END:tool -->/)
  assert.deepEqual(missingLines(DOC, [rest, ...Object.values(files)]), [])
})

test("a # line in a code block does not end a section", () => {
  assert.match(split(DOC, { "a.md": ["## Commands"] }).files["a.md"], /# not a heading\nrun\n```\n$/)
})

test("an unknown, repeated or overlapping heading is an error", () => {
  assert.throws(() => split(DOC, { "a.md": ["## Nope"] }), /0 headings/)
  assert.throws(() => split(DOC + "\n## Billing\n", { "a.md": ["## Billing"] }), /2 headings/)
  assert.throws(() => split(DOC, { "a.md": ["## Billing"], "b.md": ["### Rules"] }), /already in/)
})

test("missingLines finds a lost line, also when a copy of it stays", () => {
  assert.deepEqual(missingLines("a\nb\na", ["a\nb"]), ["a"])
})

test("the command moves the text, refuses to overwrite, and checks the result", () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "kagent-split-"))
  const run = (args, input) => spawnSync("node", [SCRIPT, ...args], { cwd: dir, input, encoding: "utf8" })
  fs.writeFileSync(path.join(dir, "old.md"), DOC)
  fs.writeFileSync(path.join(dir, "AGENTS.md"), DOC)
  const plan = JSON.stringify({ "docs/agents/billing.md": ["## Billing"] })
  assert.equal(run(["move", "AGENTS.md"], plan).status, 0)
  assert.equal(run(["check", "old.md", "AGENTS.md", "docs/agents/billing.md"]).status, 0)
  const lost = run(["check", "old.md", "AGENTS.md"])
  assert.equal(lost.status, 1)
  assert.match(lost.stdout, /- Never X/)
  fs.writeFileSync(path.join(dir, "AGENTS.md"), DOC)
  assert.equal(run(["move", "AGENTS.md"], plan).status, 1)
  assert.equal(fs.readFileSync(path.join(dir, "AGENTS.md"), "utf8"), DOC)
  fs.rmSync(dir, { recursive: true })
})

test("a plain HTML comment stays inside its section", () => {
  const doc = "# G\n## Billing\n- a\n<!-- note -->\n- never refund twice\n## Z\nz\n"
  assert.match(split(doc, { "b.md": ["## Billing"] }).files["b.md"], /never refund twice/)
})

test("the command refuses two names for one file, and a path outside the repo", () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "kagent-split-"))
  fs.writeFileSync(path.join(dir, "AGENTS.md"), DOC)
  const plans = [
    { "docs/a.md": ["## Billing"], "./docs/a.md": ["## Logs"] },
    { "docs/Api.md": ["## Billing"], "docs/api.md": ["## Logs"] },
    { "../esc.md": ["## Logs"] },
  ]
  for (const plan of plans) {
    assert.equal(spawnSync("node", [SCRIPT, "move", "AGENTS.md"], { cwd: dir, input: JSON.stringify(plan) }).status, 1)
    assert.equal(fs.readFileSync(path.join(dir, "AGENTS.md"), "utf8"), DOC)
    assert.deepEqual(fs.readdirSync(dir), ["AGENTS.md"])
  }
  fs.rmSync(dir, { recursive: true })
})

test("a tool block stays whole with a closing tag, and text after its end marker stays out of the section", () => {
  const tag = "# P\n## Billing\n- a\n<!-- tool v2 -->\nuse tool\n<!-- /tool -->\n## Z\nz\n"
  const tagged = split(tag, { "b.md": ["## Billing"] })
  assert.equal(tagged.files["b.md"], "## Billing\n- a\n")
  assert.match(tagged.rest, /<!-- tool v2 -->\nuse tool\n<!-- \/tool -->/)
  const pair = "# P\n<!-- BEGIN:x -->\n## In\nq\n<!-- END:x -->\nloose rule\n## Z\nz\n"
  assert.match(split(pair, { "b.md": ["## In"] }).rest, /<!-- END:x -->\nloose rule/)
})
