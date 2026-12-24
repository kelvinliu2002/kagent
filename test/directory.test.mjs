import { test } from "node:test"
import assert from "node:assert/strict"
import fs from "node:fs"
import path from "node:path"
import { fileURLToPath } from "node:url"
import { applyEdits, build } from "../directory/build.mjs"

const DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "directory")
const PLUGINS = ["kagent", "kagent-web"]
const onDisk = PLUGINS.flatMap((name) =>
  fs
    .readdirSync(path.join(DIR, name), { recursive: true })
    .map((file) => path.join(name, file))
    .filter((file) => !fs.statSync(path.join(DIR, file)).isDirectory())
    .map((file) => file.split(path.sep).join("/"))
)

function problems(file, data) {
  const out = []
  const inPlugin = file.split("/").slice(1).join("/")
  if (!/^(LICENSE|README\.md|\.claude-plugin\/(plugin\.json|icon\.png)|(skills|agents)\/[\w/-]+\.md)$/i.test(inPlugin)) out.push("file not allowed")
  if (/(^|\/)(CLAUDE|AGENTS)\.md$/i.test(file)) out.push("agent file name")
  if (!file.endsWith(".md")) return out
  let fence = false
  String(data).split("\n").forEach((line, i) => {
    const at = `line ${i + 1}`
    if (/^\s*```/.test(line)) {
      if (/^\s/.test(line)) out.push(`${at}: indented fence`)
      fence = !fence
      return
    }
    if (/\b(npx|bunx|uvx|pipx|curl|wget)\b|\bgit clone\b|(pnpm|yarn) dlx|\b(npm|pnpm|pip|brew) (i|install|add)\b|<kagent>|\.mjs\b/.test(line)) out.push(`${at}: runs or names outside code`)
    if (/~\/\.(claude|codex)|past chats/.test(line) && !file.endsWith("README.md")) out.push(`${at}: reads chat history`)
    if (/(^|[^`])@[\w-]/.test(line)) out.push(`${at}: @ without a backtick`)
    if (!fence && /^(\s{4,}\S|\s*([{}<$]|(import|export|const|let|function|npm|node|git|claude) ))/.test(line)) out.push(`${at}: code outside a fence`)
  })
  if (fence) out.push("open fence")
  return out
}

test("the directory plugins are up to date with the main files", () => {
  const built = build()
  const fix = "run npm run build:directory"
  assert.deepEqual([...onDisk].sort(), Object.keys(built).sort(), fix)
  for (const [file, data] of Object.entries(built)) assert.ok(data.equals(fs.readFileSync(path.join(DIR, file))), `${file} is old: ${fix}`)
})

test("the directory plugins follow the rules of the directory portal", () => {
  for (const name of PLUGINS) {
    const files = onDisk.filter((f) => f.startsWith(`${name}/`))
    for (const file of files) assert.deepEqual(problems(file, fs.readFileSync(path.join(DIR, file))), [], file)
    const size = files.filter((f) => !f.endsWith(".png")).reduce((sum, f) => sum + fs.statSync(path.join(DIR, f)).size, 0)
    assert.ok(size < 500 * 1024, `${name}: ${size} bytes`)
  }
})

test("each rule of the portal is caught", () => {
  for (const file of ["hooks/hooks.json", "a.mjs", "package.json", "packs/web/.claude-plugin/plugin.json", "skills/k-a/AGENTS.md", ".claude-plugin/marketplace.json"]) {
    assert.notDeepEqual(problems(`kagent/${file}`, ""), [], file)
  }
  for (const text of ["const a = 1", "    indented()", "Run `npx x`", "Run `npm install -g x`", "Read `<kagent>/core/CORE.md`", "Write @AGENTS.md", "  ```json\n  ```", "```text", "Read ~/.claude/projects"]) {
    assert.notDeepEqual(problems("kagent/skills/k-a/SKILL.md", text), [], text)
  }
  assert.deepEqual(problems("kagent/skills/k-a/SKILL.md", "Write `@AGENTS.md`.\n\n```json\n{}\n```\n"), [])
})

test("an edit that no longer matches the main file stops the build", () => {
  assert.throws(() => applyEdits("a", "one two", [["three", "x"]]), /0 matches/)
  assert.throws(() => applyEdits("a", "one one", [["one", "x"]]), /2 matches/)
})
