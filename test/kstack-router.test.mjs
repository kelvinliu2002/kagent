import { test } from "node:test"
import assert from "node:assert/strict"
import { spawnSync } from "node:child_process"
import fs from "node:fs"
import os from "node:os"
import path from "node:path"
import { fileURLToPath } from "node:url"

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..")
const HOOK = path.join(ROOT, "hooks", "kstack-router.mjs")

function setup() {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "kstack-test-"))
  const project = path.join(tmp, "project")
  const skill = (name, fm) => {
    const dir = path.join(project, ".claude", "skills", name)
    fs.mkdirSync(dir, { recursive: true })
    fs.writeFileSync(path.join(dir, "SKILL.md"), `---\n${fm}\n---\n\n# ${name}\n`)
  }
  skill("deploy", "name: deploy\ndescription: ALWAYS use when the user says ship or deploy.")
  skill("folded", "name: folded\ndescription:\n  Plans schema migrations.\n  Use for backfills.")
  skill("manual", "name: manual\ndescription: Only by hand.\ndisable-model-invocation: true")
  fs.writeFileSync(path.join(project, "kstack.json"), "{}\n")
  const home = path.join(tmp, "home")
  fs.mkdirSync(home)
  return { tmp, project, home, data: path.join(tmp, "data") }
}

function run(env, input) {
  const r = spawnSync("node", [HOOK], {
    input: typeof input === "string" ? input : JSON.stringify(input),
    env: { ...process.env, HOME: env.home, CLAUDE_PLUGIN_ROOT: ROOT, CLAUDE_PLUGIN_DATA: env.data },
    encoding: "utf8",
  })
  assert.equal(r.status, 0)
  return r.stdout ? JSON.parse(r.stdout).hookSpecificOutput : null
}

const prompt = (env, sid) => ({ hook_event_name: "UserPromptSubmit", session_id: sid, cwd: env.project, prompt: "deploy it" })
const start = (env, sid, source) => ({ hook_event_name: "SessionStart", session_id: sid, cwd: env.project, source })

test("first prompt adds the router with the skill list", () => {
  const env = setup()
  const out = run(env, prompt(env, "s1"))
  assert.equal(out.hookEventName, "UserPromptSubmit")
  assert.match(out.additionalContext, /<kstack-router>/)
  assert.match(out.additionalContext, /- deploy: ALWAYS use when the user says ship or deploy\./)
  assert.match(out.additionalContext, /- folded: Plans schema migrations\. Use for backfills\./)
})

test("manual-only skills are not listed", () => {
  const env = setup()
  const out = run(env, prompt(env, "s1"))
  assert.doesNotMatch(out.additionalContext, /manual/)
})

test("later prompts in the same session add nothing", () => {
  const env = setup()
  run(env, prompt(env, "s1"))
  assert.equal(run(env, prompt(env, "s1")), null)
  assert.equal(run(env, prompt(env, "s1")), null)
})

test("a new session gets the router again", () => {
  const env = setup()
  run(env, prompt(env, "s1"))
  assert.ok(run(env, prompt(env, "s2")))
})

test("/clear re-arms the check for the next prompt", () => {
  const env = setup()
  run(env, prompt(env, "s1"))
  assert.equal(run(env, start(env, "s1", "clear")), null)
  assert.ok(run(env, prompt(env, "s1")))
})

test("compaction adds the router at once and not again on the next prompt", () => {
  const env = setup()
  run(env, prompt(env, "s1"))
  const out = run(env, start(env, "s1", "compact"))
  assert.equal(out.hookEventName, "SessionStart")
  assert.match(out.additionalContext, /compacted/)
  assert.equal(run(env, prompt(env, "s1")), null)
})

test("startup and resume add nothing", () => {
  const env = setup()
  assert.equal(run(env, start(env, "s1", "startup")), null)
  assert.equal(run(env, start(env, "s1", "resume")), null)
})

test("a repo with no own skills gets the north star and the kstack skills", () => {
  const env = setup()
  fs.rmSync(path.join(env.project, ".claude"), { recursive: true })
  const out = run(env, prompt(env, "s1"))
  assert.match(out.additionalContext, /North star: no agent phobia/)
  assert.match(out.additionalContext, /- kstack:k-review:/)
  assert.doesNotMatch(out.additionalContext, /k-factory/)
})

test("the router text carries the north star", () => {
  const env = setup()
  assert.match(run(env, prompt(env, "s1")).additionalContext, /North star: no agent phobia/)
})

test("before init the hook adds nothing, even the north star", () => {
  const env = setup()
  fs.rmSync(path.join(env.project, "kstack.json"))
  assert.equal(run(env, prompt(env, "s1")), null)
  assert.equal(run(env, start(env, "s1", "compact")), null)
})

test("init in the middle of a session loads the router on the next prompt", () => {
  const env = setup()
  fs.rmSync(path.join(env.project, "kstack.json"))
  run(env, prompt(env, "s1"))
  fs.writeFileSync(path.join(env.project, "kstack.json"), "{}\n")
  assert.ok(run(env, prompt(env, "s1")))
})

test("a subfolder of an initialized repo gets the router", () => {
  const env = setup()
  const sub = path.join(env.project, "src", "deep")
  fs.mkdirSync(sub, { recursive: true })
  const out = run(env, { ...prompt(env, "s1"), cwd: sub })
  assert.match(out.additionalContext, /- deploy:/)
})

test("bad input never blocks", () => {
  const env = setup()
  assert.equal(run(env, "not json"), null)
})

test("personal skills reach the hook but not the text printed for AGENTS.md", () => {
  const env = setup()
  const dir = path.join(env.home, ".claude", "skills", "private-one")
  fs.mkdirSync(dir, { recursive: true })
  fs.writeFileSync(path.join(dir, "SKILL.md"), "---\nname: private-one\ndescription: Personal.\n---\n")
  assert.match(run(env, prompt(env, "s1")).additionalContext, /private-one/)
  const printed = spawnSync("node", [HOOK, "--print", env.project], {
    env: { ...process.env, HOME: env.home, CLAUDE_PLUGIN_ROOT: ROOT },
    encoding: "utf8",
  }).stdout
  assert.match(printed, /- deploy:/)
  assert.doesNotMatch(printed, /private-one/)
})

test("the text printed for AGENTS.md shortens the descriptions of repo skills only", () => {
  const env = setup()
  const dir = path.join(env.project, ".claude", "skills", "long-one")
  fs.mkdirSync(dir, { recursive: true })
  fs.writeFileSync(path.join(dir, "SKILL.md"), `---\nname: long-one\ndescription: ${"word ".repeat(40)}end.\n---\n`)
  const printed = spawnSync("node", [HOOK, "--print", env.project], {
    env: { ...process.env, HOME: env.home, CLAUDE_PLUGIN_ROOT: ROOT },
    encoding: "utf8",
  }).stdout
  assert.equal(printed.match(/- long-one: (.*) \(/)[1].length, 110)
  assert.match(printed, /- kstack:k-review: .*Do not read the diff before you load this\./)
  assert.match(run(env, prompt(env, "s1")).additionalContext, /- long-one: .*end\./)
})

test("the hook adds nothing when CLAUDE.md already loads the router of this version", () => {
  const block = spawnSync("node", [HOOK, "--print", ROOT], { env: { ...process.env, CLAUDE_PLUGIN_ROOT: ROOT }, encoding: "utf8" }).stdout
  const write = (env, files) => {
    for (const [f, text] of Object.entries(files)) fs.writeFileSync(path.join(env.project, f), text)
    return [run(env, prompt(env, "s1")), run(env, start(env, "s1", "compact"))]
  }
  assert.deepEqual(write(setup(), { "CLAUDE.md": "@AGENTS.md\n", "AGENTS.md": block }), [null, null])
  assert.deepEqual(write(setup(), { "CLAUDE.md": block }), [null, null])
  assert.ok(write(setup(), { "AGENTS.md": block }).every(Boolean))
  assert.ok(write(setup(), { "CLAUDE.md": "@AGENTS.md\n", "AGENTS.md": "# Rules\n" }).every(Boolean))
})

test("the hook replaces a router block from another version", () => {
  for (const tag of ["<kstack-router>", '<kstack-router version="0.0.1">', "<kagent-router>", '<kagent-router version="0.1.4">']) {
    const env = setup()
    fs.writeFileSync(path.join(env.project, "CLAUDE.md"), "@AGENTS.md\n")
    fs.writeFileSync(path.join(env.project, "AGENTS.md"), `${tag}\n- old list\n</kstack-router>\n`)
    for (const out of [run(env, prompt(env, "s1")), run(env, start(env, "s1", "compact"))]) {
      assert.match(out.additionalContext, /- kstack:k-review:/, tag)
      assert.match(out.additionalContext, /^The kstack-router or kagent-router block .* Ignore that block and follow this one\./, tag)
    }
  }
})

test("a repo with the old config name works and learns the new skill names", () => {
  const env = setup()
  fs.renameSync(path.join(env.project, "kstack.json"), path.join(env.project, "kagent.json"))
  for (const out of [run(env, prompt(env, "s1")), run(env, start(env, "s1", "compact"))]) {
    assert.match(out.additionalContext, /^This repo uses kagent, the old name of kstack\./)
    assert.match(out.additionalContext, /- kstack:k-review:/)
  }
  fs.writeFileSync(path.join(env.project, "kstack.json"), "{}\n")
  assert.doesNotMatch(run(env, prompt(env, "s2")).additionalContext, /old name/)
})

test("replacement patterns in a skill description stay as text", () => {
  const env = setup()
  const dir = path.join(env.project, ".claude", "skills", "price")
  fs.mkdirSync(dir, { recursive: true })
  fs.writeFileSync(path.join(dir, "SKILL.md"), "---\nname: price\ndescription: Use for $& or $` text.\n---\n")
  const text = run(env, prompt(env, "s1")).additionalContext
  assert.match(text, /- price: Use for \$& or \$` text\./)
  assert.equal(text.match(/<kstack-router>/g).length, 1)
})
