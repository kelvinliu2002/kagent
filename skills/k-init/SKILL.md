---
name: k-init
description: Set up kstack in this repo. Use only when the user asks to set up, init or install kstack here. Reads the repo and its past chats, backs up and rewrites the agent files, writes kstack.json.
---

# k-init

Give this repo short agent files that are true, and a check command that agents run by themselves. The user wants the big, easy wins in a few minutes. `<kstack>` is the folder two levels above this file.

Part 1 always runs. Part 2 runs only if the user chooses it. Ask nothing else. Never edit existing source or tests, and never fix old violations.

## Part 1: agent files

Change only `CLAUDE.md`, `AGENTS.md`, `.claude/`, `.agents/`, `docs/agents/` and `kstack.json` (or `kagent.json`, see below). Do not change `package.json`, lint or TypeScript config, or CI.

**Read the repo:** stack, package manager, scripts, CI, and the agent files (`CLAUDE.md`, `AGENTS.md`, `.claude/`, `.agents/`, `.cursor/`, `.github/copilot*`).

**Read past chats for this repo**, to find the conventions that the user stated ("we always", "don't", "use X, not Y"), the corrections they repeated and the commands they ran often. Keep chat text on this machine, and never copy it into a file. Print only the messages the user typed, with one script. Do not read whole transcripts.

- Claude Code: `~/.claude/projects/<absolute repo path, each non-alphanumeric character replaced by "-">/*.jsonl`. In a worktree, or a clone whose `origin` is a local folder, also use the path of that original repo.
- Codex: `~/.codex/sessions/**/rollout-*.jsonl`. Use a file when its `session_meta` record has `git.repository_url` equal to this repo's `origin`, or a `cwd` inside this repo.
- No chats, or no access to them: use `git log`, reverts and PR review comments instead, and say so in the report.

**Keep the original safe** before the first change:

- Work on a new branch, `kstack-init`.
- If a file that you will change has uncommitted edits or is untracked, or there is no git repo: copy it to `.kstack-backup/<YYYYMMDD-HHMMSS>/` with the same relative path. Write `*` to `.kstack-backup/.gitignore`.
- Then commit those files as they are ("Save edits before kstack init"), so that a revert of init keeps those edits. Leave all other uncommitted work alone.
- No git repo: skip the branch and all commits.

**Write `kstack.json`** at the repo root:

```json
{
  "version": 1,
  "check": "<the repo's own commands, joined with &&>",
  "base": "<default branch>"
}
```

If the repo has a `kagent.json` (the old name) and no `kstack.json`, do not make a second file: update `kagent.json` and use it wherever this skill says `kstack.json`.

`check` runs each time an agent stops with changed files, so it must be fast (2 minutes at most) and pass on the current code. Use the lint, typecheck and test commands that the repo already has, with only the affected tests when the test tool can do that (vitest: `npx vitest run --changed <base>`, jest: `npx jest --changedSince=<base>`). Run it once and time it. Leave out a part that is slow or fails, and name it in the report. No commands: leave `check` out.

**Write `AGENTS.md`**, and make `CLAUDE.md` one line: `@AGENTS.md`. Every agent reads this file on every task, so keep only what every task needs: what the project is, the daily commands, and the rule table (`| Rule | Enforced by |`, with `judgment` when no check exists). Add the few new rules that the user repeated most in the chats. Keep each rule and fact from the old agent files, in short form, unless it is wrong or repeated.

The router block: only if the repo is also used with agents without hooks (it has `.codex/` or `.agents/`, or past Codex chats), add the output of `node <kstack>/hooks/kstack-router.mjs --print <repo>` between `<!-- kstack -->` lines. If not, remove an old kstack or kagent block: in Claude Code the hook supplies this text and keeps it current.

If the old agent files are larger than 8000 bytes together, do not shorten their text, because a rule that you retype can lose its meaning. Move it word for word to `docs/agents/<topic>.md`, with one file for each kind of task:

- Copy the old files to a temporary folder. If the long text is in `CLAUDE.md`, move that text to `AGENTS.md` first.
- Move the sections with `node <kstack>/skills/k-init/split.mjs move AGENTS.md` and a plan on stdin, `{"docs/agents/billing.md": ["## Billing"]}`. Blocks that a tool writes between comment lines stay in `AGENTS.md`. Aim for less than 4000 bytes there, without the kstack block.
- Above the rule table, add a table `| Before you | Read |` with one row for each file. Name the concrete tasks, folders and tools. Above it write: "Read the file before you start that work. Its rules are not repeated here."
- A moved rule that protects production, money, secrets or another user's data also gets a short row in the rule table, with the path of its file: the agent must know the limit before it opens the file.
- Run `node <kstack>/skills/k-init/split.mjs check <old file> AGENTS.md docs/agents/*.md` for each old file. Put back each line it prints, unless you changed that line on purpose. Name those lines in the report.

**Commit** all of part 1 as one commit ("Set up kstack"). Stage the files by name, never `git add -A`.

## Part 2: the user chooses

Show only the items that this repo does not have yet. Items 1 and 3 need a git repo: without one, do not show them.

1. Kstack checks: no-comments and no-prose, together with the repo's own lint, for new violations only.
2. Strict presets: strict lint and TypeScript rules. Old violations are recorded, not fixed.
3. CI: run `check` on each pull request.
4. Rule checks: an automatic check for each rule in the table that one lint or config line can enforce.

Ask once with AskUserQuestion, in one call: "Install step 2?" (All, Pick, Skip) and "If you pick: which items?" (multi-select). If that tool is not available or nobody answers, skip part 2 and go to part 3. If the user replies later with their choice, start here.

For the chosen items:

- Keep uncommitted edits safe as in part 1.
- Kstack checks: copy `<kstack>/checks/` to `scripts/kstack/` as real files, and exclude that folder from the repo's formatter and linter. Add `node scripts/kstack/no-comments.mjs --base <base>` and `node scripts/kstack/no-prose.mjs --base <base>` to `check` in `kstack.json`. If `AGENTS.md` is larger than 4000 bytes, set `prose.budget["AGENTS.md"]` in `kstack.json` to its current size, so that it cannot grow.
- Strict presets, ESLint: use the rules from `<kstack>/presets/typescript/eslint.config.mjs`, keep the repo's own plugins and ignores, set each `warn` rule to `error` or `off` with its reason, then run `npx eslint . --suppress-all` once (ESLint 9.24 or later). It records old violations in `eslint-suppressions.json`. Run ESLint with `--max-warnings 0` in `check`. When old code is fixed, `--prune-suppressions` makes the file smaller. Set `linterOptions.reportUnusedDisableDirectives` to `error`, and remove old unused disable comments with `--fix --fix-type directive`. Name each rule that you turned off in the report.
- Strict presets, TypeScript: copy `<kstack>/presets/typescript/tsconfig.json` to `scripts/kstack/tsconfig.base.json` and extend it. Set each flag that fails on old code to `false`.
- Strict presets, other stacks: ruff with all rules, clippy pedantic or golangci-lint, with the tool's baseline or on changed files only.
- CI: one job that installs, gets the full git history and the base branch, and runs `check` and all tests.
- Rule checks: prove that each new check fails on a real violation. Update the rule table.
- Run `check` once. If it fails, change the config, not the source. Drop an item that you cannot make pass, and name it in the report.
- Commit all changes of part 2 as one separate commit ("Add kstack checks"), staged by name.

## Part 3: land and report

Land the branch with k-pr, with these limits. Use one review pass that only reads the diff: the reviewer runs no tests or commands. Amend each fix into the commit of its part. Merge with rebase, not squash or a merge commit, so that one plain `git revert` undoes each part. If you made a "Save edits" commit, or there is no git repo, do not land. Say so: those edits are the user's unfinished work.

Report the files you changed, the chat sources you used, the rules you added, and each old rule you removed. Then:

- "Undo": one `git revert <sha>` line for each part, with part 2 first. If there is a backup, also give its folder and the copy command. With no git repo, list the files that init created.
- If part 2 did not run and the user did not choose Skip: "Step 2 was skipped, because nobody answered." Then the numbered items, and "Reply with the numbers to install them."
- The few other large improvements that you saw, one line each.
