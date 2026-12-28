---
name: k-init
description: Set up kstack in this repo. Use only when the user asks to set up, init or install kstack here. Reads the repo and its past chats, backs up and rewrites the agent files, writes kstack.json.
---

# k-init

`<kstack>` is the folder two levels above this file. Part 1 always runs. Part 2 runs only if the user chooses it. Ask nothing else. Each part takes a few minutes. Never edit existing source or tests, and never fix old violations.

## Part 1: agent files

Change only `CLAUDE.md`, `AGENTS.md`, `.claude/`, `.agents/`, `docs/agents/` and `kstack.json` (or `kagent.json`, see step 4). Do not change `package.json`, lint or TypeScript config, or CI.

1. Read the repo: stack, package manager, scripts, CI, and the agent files (`CLAUDE.md`, `AGENTS.md`, `.claude/`, `.agents/`, `.cursor/`, `.github/copilot*`).
2. Read past chats for this repo. Keep chat text on this machine. Never copy it into a file. Use one script that prints only the messages the user typed. Do not read whole transcripts.
   - Claude Code: `~/.claude/projects/<absolute repo path, each non-alphanumeric character replaced by "-">/*.jsonl`. In a worktree, or a clone whose `origin` is a local folder, also use the path of that original repo.
   - Codex: `~/.codex/sessions/**/rollout-*.jsonl`. Use a file when its `session_meta` record has `git.repository_url` equal to this repo's `origin`, or a `cwd` inside this repo.
   - Look for stated conventions ("we always", "don't", "use X, not Y"), repeated corrections, and commands the user ran often.
   - No chats, or no access to them: use `git log`, reverts and PR review comments instead. Say so in one line of the report.
3. Keep the original safe before the first change. List the existing files that you will change.
   - Create a branch, `kstack-init`.
   - If a listed file has uncommitted edits or is untracked, or there is no git repo: copy the listed files to `.kstack-backup/<YYYYMMDD-HHMMSS>/` with the same relative paths. Write `*` to `.kstack-backup/.gitignore`.
   - Then commit the listed files as they are ("Save edits before kstack init"), so that a revert of init keeps those edits. Leave all other uncommitted work alone.
   - No git repo: skip the branch and all commits.
4. Write `kstack.json` at the repo root:
   ```json
   {
     "version": 1,
     "check": "<the repo's own commands, joined with &&>",
     "base": "<default branch>"
   }
   ```
   If the repo has a `kagent.json` (the old name) and no `kstack.json`, do not make a second file: update `kagent.json` and use it wherever this skill says `kstack.json`.
   `check` runs each time an agent stops with changed files. Use the lint, typecheck and test commands that the repo already has. Use the form that runs only affected tests when the test tool has one (vitest: `npx vitest run --changed <base>`, jest: `npx jest --changedSince=<base>`). Run it once. Do not run the full test suite when there is such a form. Time each part, with a limit of 2 minutes for all of them together. Leave out a part that does not fit, and name it in the report. If a part fails on the current code, remove that part and name it in the report. No commands: leave `check` out.
5. Pick at most 5 new rules from the past chats: the ones the user repeated most.
6. Write `AGENTS.md` with only: the commands, the rule table (`| Rule | Enforced by |`, with `judgment` when no check exists), and, only if the repo is also used with agents without hooks (it has `.codex/` or `.agents/`, or past Codex chats), the output of `node <kstack>/hooks/kstack-router.mjs --print <repo>` between `<!-- kstack -->` lines. If not, remove an old kstack or kagent block: in Claude Code the hook supplies this text and keeps it current. Keep each rule and fact from the old agent files, in short form, unless it is wrong or repeated. Make `CLAUDE.md` one line: `@AGENTS.md`.
   If the old agent files are larger than 8000 bytes together, do not shorten their text. Move it:
   - Copy the old files to a temporary folder. If the long text is in `CLAUDE.md`, move that text to `AGENTS.md` first.
   - Keep in `AGENTS.md` only what every task needs: what the project is, at most 8 daily commands, the rule table, and blocks that a tool writes between comment lines. Aim for less than 4000 bytes without the kstack block.
   - Move all other sections, the full command list too, word for word, to `docs/agents/<topic>.md`: `node <kstack>/skills/k-init/split.mjs move AGENTS.md` with a plan on stdin, `{"docs/agents/billing.md": ["## Billing"]}`. Aim for 4 to 10 files, one for each kind of task. Do not retype the text.
   - Add a table `| Before you | Read |` above the rule table, with one row for each file. Name the concrete tasks, folders and tools in the first column. Above it write: "Read the file before you start that work. Its rules are not repeated here."
   - Give each moved rule that protects production, money, secrets or another user's data one row of at most 150 characters in the rule table, with the path of its file. The agent must know the limit before it opens the file. Other moved rules get no row.
   - Run `node <kstack>/skills/k-init/split.mjs check <old file> AGENTS.md docs/agents/*.md` for each old file. Put back each line it prints, unless you changed that line on purpose. Name those lines in the report.
7. Commit all changes of part 1 as one commit ("Set up kstack"). Stage the files by name, never `git add -A`.

## Part 2: the user chooses

Show only the items that this repo does not have yet. Items 1 and 3 need a git repo: without one, do not show them.

1. Kstack checks: no-comments and no-prose, together with the repo's own lint, for new violations only.
2. Strict presets: strict lint and TypeScript rules. Old violations are recorded, not fixed.
3. CI: run `check` on each pull request.
4. Rule checks: an automatic check for each rule in the table that one lint or config line can enforce.

Ask once with AskUserQuestion, in one call: "Install step 2?" (All, Pick, Skip) and "If you pick: which items?" (multi-select). If that tool is not available or nobody answers, skip part 2 and go to part 3. If the user replies later with their choice, start here.

For the chosen items:

- Back up the files that you will change as in step 3 of part 1, if they have uncommitted edits or are untracked. Commit those edits first, on their own.
- Kstack checks: copy `<kstack>/checks/` to `scripts/kstack/` as real files, and exclude that folder from the repo's formatter and linter. Add `node scripts/kstack/no-comments.mjs --base <base>` and `node scripts/kstack/no-prose.mjs --base <base>` to `check` in `kstack.json`. If `AGENTS.md` is larger than 4000 bytes, set `prose.budget["AGENTS.md"]` in `kstack.json` to its current size, so that it cannot grow.
- Strict presets, ESLint: use the rules from `<kstack>/presets/typescript/eslint.config.mjs`, keep the repo's own plugins and ignores, then run `npx eslint . --suppress-all` once. It records old violations in `eslint-suppressions.json`. Set a rule that cannot be suppressed to `warn`.
- Strict presets, TypeScript: copy `<kstack>/presets/typescript/tsconfig.json` to `scripts/kstack/tsconfig.base.json` and extend it. Set each flag that fails on old code to `false`.
- Strict presets, other stacks: ruff with all rules, clippy pedantic or golangci-lint, with the tool's baseline or on changed files only.
- CI: one job that installs, gets the full git history and the base branch, and runs `check` and all tests.
- Rule checks: prove that each new check fails on a real violation. Update the rule table.
- Run `check` once. If it fails, change the config, not the source. If an item still fails after one fix, remove it and name it in the report.
- Commit all changes of part 2 as one separate commit ("Add kstack checks"), staged by name.

## Part 3: land and report

1. Land the branch with k-pr, with these limits. Use one review pass that only reads the diff: the reviewer runs no tests or commands. Amend each fix into the commit of its part. Merge with rebase, not squash or a merge commit, so that one plain `git revert` undoes each part. If you made a "Save edits" commit, or there is no git repo, do not land. Say so: those edits are the user's unfinished work.
2. Report: the files you changed, the chat sources you used, the rules you added, and each old rule you removed. Then:
   - "Undo": one `git revert <sha>` line for each part, with part 2 first. If there is a backup, also give its folder and the copy command. With no git repo, list the files that init created.
   - If part 2 did not run and the user did not choose Skip: "Step 2 was skipped, because nobody answered." Then the numbered items, and "Reply with the numbers to install them."
   - At most 3 other large improvements, one line each.
