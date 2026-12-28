import { test } from "node:test"
import assert from "node:assert/strict"
import { spawnSync } from "node:child_process"
import fs from "node:fs"
import os from "node:os"
import path from "node:path"
import { fileURLToPath } from "node:url"
import { parseFrontmatter } from "../hooks/kagent-router.mjs"
import { manifests } from "../scripts/bump.mjs"

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..")
const read = (p) => fs.readFileSync(path.join(ROOT, p), "utf8")
const json = (p) => JSON.parse(read(p))

const skillDirs = ["skills", "packs/web/skills", "packs/convex/skills"].flatMap((d) =>
  fs.readdirSync(path.join(ROOT, d)).map((n) => path.join(d, n))
)

test("every skill has a k- name that matches its folder and a short description", () => {
  for (const dir of skillDirs) {
    const fm = parseFrontmatter(read(path.join(dir, "SKILL.md")))
    assert.equal(fm.name, path.basename(dir), dir)
    assert.match(fm.name, /^k-[a-z0-9-]+$/, dir)
    assert.ok(fm.description.length <= 250, `${dir}: description is ${fm.description.length} chars`)
    const extra = Object.keys(fm).filter((k) => !["name", "description", "disable-model-invocation"].includes(k))
    assert.deepEqual(extra, [], dir)
  }
})

test("every auto skill in the core has trigger evals", () => {
  const evals = json("evals/triggers.json")
  for (const dir of fs.readdirSync(path.join(ROOT, "skills"))) {
    const fm = parseFrontmatter(read(`skills/${dir}/SKILL.md`))
    if (fm["disable-model-invocation"] === "true") continue
    assert.ok(evals[dir]?.load?.length >= 3, `${dir}: needs 3 load prompts`)
    assert.ok(evals[dir]?.skip?.length >= 1, `${dir}: needs 1 skip prompt`)
  }
})

test("marketplace sources exist and have manifests", () => {
  for (const p of json(".claude-plugin/marketplace.json").plugins) {
    const m = json(path.join(p.source, ".claude-plugin/plugin.json"))
    assert.equal(m.name, p.name)
  }
})

test("versions agree", () => {
  const v = json("package.json").version
  const files = manifests(ROOT)
  assert.equal(files.length, 6)
  for (const p of files) assert.equal(json(p).version, v, `${p}: run npm run bump`)
  assert.ok(read("README.md").includes(`Status: v${v}.`), "README.md: run npm run bump")
})

test("bump sets one version everywhere and refuses a bad one", () => {
  const copy = path.join(fs.mkdtempSync(path.join(os.tmpdir(), "kagent-bump-")), "kagent")
  fs.cpSync(ROOT, copy, { recursive: true, filter: (f) => ![".git", "node_modules"].includes(path.basename(f)) })
  const bump = (...args) => spawnSync("node", [path.join(copy, "scripts/bump.mjs"), ...args], { encoding: "utf8" })
  const versions = () => ["package.json", ...manifests(copy)].map((p) => JSON.parse(fs.readFileSync(path.join(copy, p), "utf8")).version)
  const before = versions()
  assert.equal(bump().status, 1)
  assert.equal(bump("v9").status, 1)
  assert.deepEqual(versions(), before)
  assert.equal(bump("9.8.7").status, 0)
  assert.deepEqual([...new Set(versions())], ["9.8.7"])
  assert.match(fs.readFileSync(path.join(copy, "README.md"), "utf8"), /Status: v9\.8\.7\./)
  fs.rmSync(path.dirname(copy), { recursive: true, force: true })
})

test("hook commands point at files that exist", () => {
  for (const base of [".", "packs/convex"]) {
    const hooks = json(path.join(base, "hooks/hooks.json")).hooks
    for (const groups of Object.values(hooks)) {
      for (const g of groups) {
        for (const h of g.hooks) {
          const rel = h.command.match(/\$\{CLAUDE_PLUGIN_ROOT\}\/([^"]+)/)[1]
          assert.ok(fs.existsSync(path.join(ROOT, base, rel)), rel)
        }
      }
    }
  }
})

test("convex guidance fires once per session for convex files only", async () => {
  process.env.CLAUDE_PLUGIN_DATA = fs.mkdtempSync(path.join(os.tmpdir(), "kagent-convex-"))
  const { guidance } = await import("../packs/convex/hooks/convex-guidance.mjs")
  const ev = (file, sid = "s") => guidance({ session_id: sid, cwd: "/repo", tool_input: { file_path: file } })
  assert.equal(ev("/repo/src/a.ts"), null)
  assert.equal(ev("/repo/convex/_generated/api.ts"), null)
  assert.match(ev("/repo/convex/users.ts"), /guidelines\.md/)
  assert.equal(ev("/repo/convex/users.ts"), null)
  fs.rmSync(process.env.CLAUDE_PLUGIN_DATA, { recursive: true, force: true })
})
