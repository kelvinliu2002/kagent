#!/usr/bin/env node
import { spawn, spawnSync } from "node:child_process"
import fs from "node:fs"
import os from "node:os"
import path from "node:path"
import readline from "node:readline"
import { fileURLToPath } from "node:url"
import { parseArgs } from "node:util"
import { buildContext } from "../hooks/kstack-router.mjs"

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..")
const PARALLEL = 6
const MODES = ["hook", "print", "directory-before", "directory-after"]
const TIMEOUT_MS = 180000
const cases = JSON.parse(fs.readFileSync(path.join(ROOT, "evals", "triggers.json"), "utf8"))
const { values, positionals } = parseArgs({
  allowPositionals: true,
  options: { mode: { type: "string", default: "print" }, runs: { type: "string", default: "1" }, model: { type: "string", default: "opus" } },
})
const [onlySkill, onlyPrompt] = positionals
if (!MODES.includes(values.mode)) throw new Error(`--mode must be one of: ${MODES.join(", ")}`)
if (!/^[1-9]\d*$/.test(values.runs)) throw new Error("--runs must be a positive whole number")
const PLUGIN = values.mode.startsWith("directory") ? path.join(ROOT, "directory", "kstack") : ROOT

const PAGER = "export function pageCount(total: number, size: number) {\n  return Math.floor(total / size)\n}\n"
const FIXTURE = {
  "package.json": '{ "name": "tally", "private": true, "scripts": { "deploy": "vercel deploy --prod" }, "dependencies": { "next": "16.0.0", "react": "19.2.0" } }\n',
  "README.md": "# Tally\n\nExpense tracking for small teams. Snap a receipt, Tally files it.\n",
  "app/page.tsx": "export default function Home() {\n  return <main>Tally</main>\n}\n",
  "app/settings/page.tsx": 'export default function Settings() {\n  return <form><label>Team name <input name="team" /></label></form>\n}\n',
  "lib/metrics.ts": "export const metrics = { activeTeams: 412, receiptsFiled: 18230, avgMinutesToFile: 3.4 }\n",
  "lib/pager.ts": PAGER,
}

function routerText(dir) {
  if (values.mode === "print") return buildContext("print", [dir])
  if (values.mode === "directory-after") return fs.readFileSync(path.join(PLUGIN, "skills/k-init/SKILL.md"), "utf8").match(/```text\n([\s\S]*?)\n```/)[1]
  return ""
}

function makeRepo() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "kstack-eval-"))
  const git = (...args) => spawnSync("git", ["-c", "user.name=eval", "-c", "user.email=eval@example.com", ...args], { cwd: dir })
  for (const [file, text] of Object.entries(FIXTURE)) {
    fs.mkdirSync(path.dirname(path.join(dir, file)), { recursive: true })
    fs.writeFileSync(path.join(dir, file), text)
  }
  if (values.mode !== "directory-before") fs.writeFileSync(path.join(dir, "kstack.json"), "{}\n")
  const router = routerText(dir)
  fs.writeFileSync(path.join(dir, "AGENTS.md"), `# Tally\n${router && `\n<!-- kstack -->\n${router}\n<!-- kstack -->\n`}`)
  fs.writeFileSync(path.join(dir, "CLAUDE.md"), "@AGENTS.md\n")
  git("init", "-q", "-b", "main")
  git("add", ".")
  git("commit", "-qm", "Tally")
  git("checkout", "-qb", "fix-page-count")
  fs.writeFileSync(path.join(dir, "lib/pager.ts"), PAGER.replace("floor", "ceil"))
  git("commit", "-qam", "Round the page count up")
  return dir
}

function isLoad(block, skill) {
  if (block.type !== "tool_use") return false
  const { skill: name, file_path: file } = block.input
  return name === skill || name === `kstack:${skill}` || Boolean(file?.endsWith(`skills/${skill}/SKILL.md`))
}

async function run(skill, prompt) {
  const dir = makeRepo()
  const child = spawn(
    "claude",
    ["-p", prompt, "--plugin-dir", PLUGIN, "--setting-sources", "project", "--strict-mcp-config", "--model", values.model, "--output-format", "stream-json", "--verbose", "--max-turns", "3", "--permission-mode", "manual"],
    { cwd: dir, stdio: ["ignore", "pipe", "ignore"], timeout: TIMEOUT_MS }
  )
  const closed = new Promise((resolve) => child.on("close", resolve).on("error", resolve))
  let state = "error"
  for await (const line of readline.createInterface({ input: child.stdout })) {
    if (!line.startsWith("{")) continue
    const event = JSON.parse(line)
    if (event.type === "assistant" && event.message.content.some((b) => isLoad(b, skill))) {
      state = "loaded"
      child.kill()
      break
    }
    if (event.type === "result" && (event.subtype === "error_max_turns" || !event.is_error)) state = "not loaded"
  }
  await closed
  fs.rmSync(dir, { recursive: true, force: true })
  return state
}

const queue = Object.entries(cases).flatMap(([skill, { load, skip }]) => [
  ...load.map((prompt) => ({ skill, kind: "load", prompt, want: "loaded" })),
  ...skip.map((prompt) => ({ skill, kind: "skip", prompt, want: "not loaded" })),
])
  .filter((c) => (!onlySkill || c.skill === onlySkill) && (!onlyPrompt || c.prompt === onlyPrompt))
  .flatMap((c) => Array.from({ length: Number(values.runs) }, () => c))

if (!queue.length) throw new Error("No prompt matches")

let failed = 0
const rates = {}
async function worker() {
  for (let c = queue.shift(); c; c = queue.shift()) {
    const state = await run(c.skill, c.prompt)
    const label = state === "error" ? "ERROR" : state === c.want ? "pass" : "FAIL"
    if (label !== "pass") failed++
    rates[c.skill] ??= { load: [0, 0, 0], skip: [0, 0, 0] }
    const rate = rates[c.skill][c.kind]
    rate[0] += state === "loaded"
    rate[1]++
    rate[2] += state === "error"
    process.stdout.write(`${label}  ${c.skill}  ${c.kind}  ${c.prompt}\n`)
  }
}
await Promise.all(Array.from({ length: PARALLEL }, worker))
process.stdout.write(`\nmode ${values.mode}, model ${values.model}\n| skill | loads when it must | loads when it must not | errors |\n| --- | --- | --- | --- |\n`)
for (const skill of Object.keys(cases).filter((s) => rates[s])) {
  const { load, skip } = rates[skill]
  process.stdout.write(`| ${skill} | ${load[0]}/${load[1]} | ${skip[0]}/${skip[1]} | ${load[2] + skip[2]} |\n`)
}
process.stdout.write(`\n${failed} failed\n`)
process.exitCode = failed ? 1 : 0
