#!/usr/bin/env node
import { spawnSync } from "node:child_process"
import fs from "node:fs"
import path from "node:path"
import { fileURLToPath } from "node:url"
import { isMain } from "../checks/lib.mjs"

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..")

export function manifests(root) {
  const packs = fs
    .readdirSync(path.join(root, "packs"), { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => `packs/${entry.name}/.claude-plugin/plugin.json`)
  const directory = ["directory/kagent/.claude-plugin/plugin.json", "directory/kagent-web/.claude-plugin/plugin.json"]
  return [".claude-plugin/plugin.json", ".codex-plugin/plugin.json", ...packs, ...directory]
}

function replaceOnce(file, pattern, text) {
  const full = path.join(ROOT, file)
  const old = fs.readFileSync(full, "utf8")
  if (!pattern.test(old)) throw new Error(`${file}: no version found`)
  fs.writeFileSync(full, old.replace(pattern, text))
}

if (isMain(import.meta.url)) {
  const version = process.argv[2]
  if (!/^\d+\.\d+\.\d+$/.test(version || "")) {
    console.error("Usage: npm run bump <major.minor.patch>")
    process.exit(1)
  }
  for (const file of ["package.json", ...manifests(ROOT)]) replaceOnce(file, /"version": "[^"]*"/, `"version": "${version}"`)
  replaceOnce("README.md", /Status: v\d+\.\d+\.\d+\./, `Status: v${version}.`)
  process.exit(spawnSync("node", [path.join(ROOT, "directory/build.mjs")], { stdio: "inherit" }).status ?? 1)
}
