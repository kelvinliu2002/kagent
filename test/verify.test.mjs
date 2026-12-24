import { test } from "node:test"
import assert from "node:assert/strict"
import { execFileSync } from "node:child_process"
import fs from "node:fs"
import os from "node:os"
import path from "node:path"
import { verify } from "../hooks/kagent-verify.mjs"

function repo(check) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "kagent-ver-"))
  execFileSync("git", ["init", "-q"], { cwd: dir })
  if (check !== undefined) fs.writeFileSync(path.join(dir, "kagent.json"), JSON.stringify({ check }))
  execFileSync("git", ["add", "-A"], { cwd: dir })
  execFileSync("git", ["-c", "user.email=t@e.c", "-c", "user.name=t", "commit", "-qm", "i", "--allow-empty"], { cwd: dir })
  return dir
}

test("clean tree skips the check", () => {
  assert.equal(verify({ cwd: repo("exit 1") }), null)
})

test("failing check on a dirty tree returns the output", () => {
  const dir = repo("echo broken-thing && exit 1")
  fs.writeFileSync(path.join(dir, "x.txt"), "x")
  const msg = verify({ cwd: dir })
  assert.match(msg, /kagent check failed/)
  assert.match(msg, /broken-thing/)
})

test("passing check returns nothing", () => {
  const dir = repo("exit 0")
  fs.writeFileSync(path.join(dir, "x.txt"), "x")
  assert.equal(verify({ cwd: dir }), null)
})

test("a second stop does not loop", () => {
  const dir = repo("exit 1")
  fs.writeFileSync(path.join(dir, "x.txt"), "x")
  assert.equal(verify({ cwd: dir, stop_hook_active: true }), null)
})

test("repo without kagent.json is skipped", () => {
  const dir = repo()
  fs.writeFileSync(path.join(dir, "x.txt"), "x")
  assert.equal(verify({ cwd: dir }), null)
})

test("a passing check with a large output passes", () => {
  const dir = repo("node -e 'process.stdout.write(\"x\".repeat(2e6))'")
  fs.writeFileSync(path.join(dir, "x.txt"), "x")
  assert.equal(verify({ cwd: dir }), null)
})

test("an invalid kagent.json is reported", () => {
  const dir = repo("exit 0")
  fs.writeFileSync(path.join(dir, "kagent.json"), '{"check":"exit 1",}')
  assert.match(verify({ cwd: dir }), /kagent\.json is not valid JSON/)
})

test("the kagent.json of a parent folder does not apply inside another git repo", () => {
  const outer = repo("exit 1")
  const inner = path.join(outer, "inner")
  fs.mkdirSync(inner)
  execFileSync("git", ["init", "-q"], { cwd: inner })
  fs.writeFileSync(path.join(inner, "x.txt"), "x")
  assert.equal(verify({ cwd: inner }), null)
})
