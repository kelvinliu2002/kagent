import { test } from "node:test"
import assert from "node:assert/strict"
import { execFileSync } from "node:child_process"
import fs from "node:fs"
import path from "node:path"
import { verify } from "../hooks/kstack-verify.mjs"
import { gitRepo, tempDir } from "./helpers.mjs"

const repo = (check) => gitRepo(check === undefined ? {} : { "kstack.json": JSON.stringify({ check }) }).dir

test("clean tree skips the check", () => {
  assert.equal(verify({ cwd: repo("exit 1") }), null)
})

test("failing check on a dirty tree returns the output", () => {
  const dir = repo("echo broken-thing && exit 1")
  fs.writeFileSync(path.join(dir, "x.txt"), "x")
  const msg = verify({ cwd: dir })
  assert.match(msg, /kstack check failed/)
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

test("repo without kstack.json is skipped", () => {
  const dir = repo()
  fs.writeFileSync(path.join(dir, "x.txt"), "x")
  assert.equal(verify({ cwd: dir }), null)
})

test("a passing check with a large output passes", () => {
  const dir = repo("node -e 'process.stdout.write(\"x\".repeat(2e6))'")
  fs.writeFileSync(path.join(dir, "x.txt"), "x")
  assert.equal(verify({ cwd: dir }), null)
})

test("the old config name kagent.json still runs its check, and kstack.json wins", () => {
  const dir = repo("echo new; exit 1")
  fs.renameSync(path.join(dir, "kstack.json"), path.join(dir, "kagent.json"))
  assert.match(verify({ cwd: dir }), /new/)
  fs.writeFileSync(path.join(dir, "kstack.json"), '{"check":"true"}')
  assert.equal(verify({ cwd: dir }), null)
  fs.rmSync(path.join(dir, "kstack.json"))
  fs.writeFileSync(path.join(dir, "kagent.json"), "{,}")
  assert.match(verify({ cwd: dir }), /kagent\.json is not valid JSON/)
})

test("an invalid kstack.json is reported", () => {
  const dir = repo("exit 0")
  fs.writeFileSync(path.join(dir, "kstack.json"), '{"check":"exit 1",}')
  assert.match(verify({ cwd: dir }), /kstack\.json is not valid JSON/)
})

test("above one kstack repo its check runs, above more than one no check runs", () => {
  const above = tempDir()
  const add = (name) => {
    fs.renameSync(repo("echo broken-thing; exit 1"), path.join(above, name))
    fs.writeFileSync(path.join(above, name, "x.txt"), "x")
  }
  add("one")
  assert.match(verify({ cwd: above }), /broken-thing/)
  add("two")
  assert.equal(verify({ cwd: above }), null)
})

test("the kstack.json of a parent folder does not apply inside another git repo", () => {
  const outer = repo("exit 1")
  const inner = path.join(outer, "inner")
  fs.mkdirSync(inner)
  execFileSync("git", ["init", "-q"], { cwd: inner })
  fs.writeFileSync(path.join(inner, "x.txt"), "x")
  assert.equal(verify({ cwd: inner }), null)
})
