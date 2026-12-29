import { test } from "node:test"
import assert from "node:assert/strict"
import { spawn, spawnSync } from "node:child_process"
import fs from "node:fs"
import { once } from "node:events"
import path from "node:path"
import { setTimeout } from "node:timers/promises"
import { ROOT, tempDir, writeFiles } from "./helpers.mjs"

const HOOK = path.join(ROOT, "hooks", "kstack-router.mjs")

const skillFile = (frontmatter) => `---\n${frontmatter}\n---\n`

function setup() {
  const tmp = tempDir()
  const project = path.join(tmp, "project")
  const home = path.join(tmp, "home")
  writeFiles(project, {
    "kstack.json": "{}\n",
    ".claude/skills/deploy/SKILL.md": skillFile("name: deploy\ndescription: ALWAYS use when the user says ship or deploy."),
    ".claude/skills/folded/SKILL.md": skillFile("name: folded\ndescription:\n  Plans schema migrations.\n  Use for backfills."),
    ".claude/skills/manual/SKILL.md": skillFile("name: manual\ndescription: Only by hand.\ndisable-model-invocation: true"),
  })
  fs.mkdirSync(home)
  return { project, home, data: path.join(tmp, "data") }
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

function print(env) {
  return spawnSync("node", [HOOK, "--print", env.project], { env: { ...process.env, HOME: env.home, CLAUDE_PLUGIN_ROOT: ROOT }, encoding: "utf8" }).stdout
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

test("a letter that arrives in two parts stays whole", async () => {
  const env = setup()
  const cwd = path.join(env.home, "café")
  writeFiles(cwd, { "kstack.json": "{}\n" })
  const input = Buffer.from(JSON.stringify({ ...prompt(env, "s1"), cwd }))
  const middle = input.indexOf("é") + 1
  const child = spawn("node", [HOOK], { env: { ...process.env, HOME: env.home, CLAUDE_PLUGIN_ROOT: ROOT, CLAUDE_PLUGIN_DATA: env.data } })
  let out = ""
  child.stdout.on("data", (chunk) => (out += chunk))
  child.stdin.write(input.subarray(0, middle))
  await setTimeout(300)
  child.stdin.end(input.subarray(middle))
  await once(child, "close")
  assert.match(out, /North star/)
})

test("personal skills reach the hook but not the text printed for AGENTS.md", () => {
  const env = setup()
  writeFiles(env.home, { ".claude/skills/private-one/SKILL.md": skillFile("name: private-one\ndescription: Personal.") })
  assert.match(run(env, prompt(env, "s1")).additionalContext, /private-one/)
  const printed = print(env)
  assert.match(printed, /- deploy:/)
  assert.doesNotMatch(printed, /private-one/)
})

test("the text printed for AGENTS.md shortens the descriptions of repo skills only", () => {
  const env = setup()
  writeFiles(env.project, { ".claude/skills/long-one/SKILL.md": skillFile(`name: long-one\ndescription: ${"word ".repeat(40)}end.`) })
  const printed = print(env)
  assert.equal(printed.match(/- long-one: (.*) \(/)[1].length, 110)
  assert.match(printed, /- kstack:k-review: .*Do not read the diff before you load this\./)
  assert.match(run(env, prompt(env, "s1")).additionalContext, /- long-one: .*end\./)
})

test("the hook adds nothing when CLAUDE.md already loads the router of this version", () => {
  const block = print(setup())
  const write = (env, files) => {
    writeFiles(env.project, files)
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
    writeFiles(env.project, { "CLAUDE.md": "@AGENTS.md\n", "AGENTS.md": `${tag}\n- old list\n</kstack-router>\n` })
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
  writeFiles(env.project, { ".claude/skills/price/SKILL.md": skillFile("name: price\ndescription: Use for $& or $` text.") })
  const text = run(env, prompt(env, "s1")).additionalContext
  assert.match(text, /- price: Use for \$& or \$` text\./)
  assert.equal(text.match(/<kstack-router>/g).length, 1)
})
