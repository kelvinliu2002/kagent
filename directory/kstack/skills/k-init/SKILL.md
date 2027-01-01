---
name: k-init
description: Set up kstack in this repo. Use only when the user asks to set up, init or install kstack here. Reads the repo and its git history, backs up and rewrites the agent files, writes kstack.json.
---

# k-init

Give this repo short agent files that are true, and a check command that agents run by themselves. The user wants the big, easy wins in a few minutes.

Part 1 always runs. Part 2 runs only if the user chooses it. All work stays on a local branch. Never edit existing source or tests, and never fix old violations.

## Part 1: agent files

Change only `CLAUDE.md`, `AGENTS.md`, `.claude/`, `.agents/`, `docs/agents/` and `kstack.json` (or `kagent.json`, see below). Do not change `package.json`, lint or TypeScript config, or CI.

**Read the repo:** stack, package manager, scripts, CI, and the agent files (`CLAUDE.md`, `AGENTS.md`, `.claude/`, `.agents/`, `.cursor/`, `.github/copilot*`).

**Find the rules that people repeat** in `git log`, reverts and PR review comments: stated conventions ("we always", "don't", "use X, not Y") and repeated corrections. Do not read chat logs. No git repo: use only the rules in the old agent files.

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

k-review, k-pr and k-ship run `check`, so it must be fast (2 minutes at most) and pass on the current code. Use the lint, typecheck and test commands that the repo already has, with only the affected tests when the test tool can do that (vitest: `vitest run --changed <base>`, jest: `jest --changedSince=<base>`, through the repo's package manager). Run it once and time it. Leave out a part that is slow or fails, and name it in the report. No commands: leave `check` out.

**Write `AGENTS.md`**, and make `CLAUDE.md` one line: `@AGENTS.md`. Every agent reads this file on every task, so keep only what every task needs: what the project is, the daily commands, and the rule table (`| Rule | Enforced by |`, with `judgment` when no check exists). Add the few new rules that people repeated most. Keep each rule and fact from the old agent files, in short form. Write a repeated rule once. If a rule looks wrong, keep it and name it in the report.

Also add one line "Run the `check` command in `kstack.json` before you say that a change is done." if `kstack.json` has a `check`, and the router block from the end of this file between `<!-- kstack -->` lines, in place of an old kstack or kagent block.

If the old agent files are larger than 8000 bytes together, do not shorten their text, because a rule that you retype can lose its meaning. Move it word for word to `docs/agents/<topic>.md`, with one file for each kind of task:

- Copy the old files to a temporary folder. If the long text is in `CLAUDE.md`, move that text to `AGENTS.md` first.
- Copy line ranges with a shell command. Do not retype the text. Blocks that a tool writes between comment lines stay in `AGENTS.md`. Aim for less than 4000 bytes there, without the kstack block.
- Above the rule table, add a table `| Before you | Read |` with one row for each file. Name the concrete tasks, folders and tools. Above it write: "Read the file before you start that work. Its rules are not repeated here."
- A moved rule that protects production, money, secrets or another user's data also gets a short row in the rule table, with the path of its file: the agent must know the limit before it opens the file.
- For each old file, use a shell command to list each line that is in none of `AGENTS.md` and `docs/agents/*.md`. Put back each line it lists, unless you changed that line on purpose. Name those lines in the report.

**Commit** all of part 1 as one commit ("Set up kstack"). Stage the files by name, never `git add -A`.

## Part 2: the user chooses

Show only the items that this repo does not have yet. Item 2 needs a git repo: without one, do not show it.

1. Strict presets: strict lint and TypeScript rules. Old violations are recorded, not fixed.
2. CI: run `check` on each pull request.
3. Rule checks: an automatic check for each rule in the table that one lint or config line can enforce.

Ask once with AskUserQuestion, in one call: "Install step 2?" (All, Pick, Skip) and "If you pick: which items?" (multi-select). If that tool is not available or nobody answers, skip part 2 and go to part 3. If the user replies later with their choice, start here.

For the chosen items:

- Keep uncommitted edits safe as in part 1.
- Strict presets, ESLint: turn on the strict rule sets that the repo's installed plugins have, keep the repo's own plugins and ignores, set each `warn` rule to `error` or `off` with its reason, then run the repo's own ESLint once with `--suppress-all` (ESLint 9.24 or later). It records old violations in `eslint-suppressions.json`. Run ESLint with `--max-warnings 0` in `check`. When old code is fixed, `--prune-suppressions` makes the file smaller. Set `linterOptions.reportUnusedDisableDirectives` to `error`, and remove old unused disable comments with `--fix --fix-type directive`. Name each rule that you turned off in the report.
- Strict presets, TypeScript: turn on `strict`, `noUncheckedIndexedAccess`, `exactOptionalPropertyTypes`, `noImplicitOverride`, `noImplicitReturns`, `noFallthroughCasesInSwitch`, `noUnusedLocals` and `noUnusedParameters`. Set each flag that fails on old code to `false`.
- Strict presets, other stacks: ruff with all rules, clippy pedantic or golangci-lint, with the tool's baseline or on changed files only.
- CI: one job that installs, gets the full git history and the base branch, and runs `check` and all tests.
- Rule checks: prove that each new check fails on a real violation. Update the rule table.
- Run `check` once. If it fails, change the config, not the source. Drop an item that you cannot make pass, and name it in the report.
- Commit all changes of part 2 as one separate commit ("Add strict checks"), staged by name.

## Part 3: review and report

Start the `k-reviewer` agent once on the diff of the init commits, without the "Save edits" commit, the way k-review does. Fix the findings that the diff proves, run `check` once if there is one, and amend each fix into the commit of its part. The work ends on the local branch `kstack-init`, ready for a PR. Tell the user to use a rebase merge, so that one plain `git revert` undoes each part. If you made a "Save edits" commit, say that the branch also holds the user's unfinished work. No git repo: skip the review.

Report the branch, the files you changed, the rules you added, and each old rule that looks wrong. Then:

- "Undo": one `git revert <sha>` line for each part, with part 2 first. If there is a backup, also give its folder and the copy command. With no git repo, list the files that init created.
- If part 2 did not run and the user did not choose Skip: "Step 2 was skipped, because nobody answered." Then the numbered items, and "Reply with the numbers to install them."
- The few other large improvements that you saw, one line each.

## Router block

Copy the text inside the fence word for word. Under "Skills:" also add one line for each skill in the repo's `.claude/skills/` and `.agents/skills/`, in the form `- name: description (path)`, with at most 110 characters of its description.

```text
<kstack-router>
kstack skill check. Do this at the start of each new task.

North star: agents do the work. Do the research, edits, tests and review yourself. Ask the user for a product choice or a missing fact. These rules give no permission to push, merge, publish, deploy, send or delete something that the user did not ask for. For a PR: an independent review agent reviews the diff, and you fix the findings.

Run independent work in parallel. Use subagents when it helps, at most 5.

Keep the base clean at all times. Agents work from what is in their context, so a messy pattern spreads into the next output. Leave the code you touch clean, and delete what you replace.

Write no code comments. Let names, types and structure say what the code does. Keep a `why:` comment only for a constraint that the team cannot change, and a tool directive only with its reason.

The codebase is the memory. Put what you learn into names, types, tests, checks and the rule table, not into notes or new docs that the task did not ask for. The next agent reads the code, not your notes.

A warning stays only after you check it, and only on purpose. For each one: fix the code and make the rule an error, keep an exception with its reason next to it, or turn the rule off with its reason. A baseline or suppressions file keeps old violations, so zero warnings alone does not prove clean code. That file may only get smaller.

Before you reply or take any action:

1. Check each skill below against the current task. Decide YES or NO for each one.
2. For each YES, load the skill first, before you read files, run git or ask a question. Decide from the words of the request, not from what the repo contains. Use the Skill tool, or Read the SKILL.md at the listed path.
3. Follow each loaded skill for the rest of the task.
4. When the user starts a new, different task later in this session, do this check again with this same list.
5. If no skill applies, continue normally.

Do not show the YES/NO checks in your reply unless the user asks for them.

Skills:
- kstack:k-catchup: ALWAYS use when the user says "catch me up", "what happened", "where are we" or "tl;dr", or returns after a long agent run. Explains what changed in THIS chat since their last message and what waits on them. For earlier work, use k-recall.
- kstack:k-design: ALWAYS use when building or restyling any UI: a page, screen, component, landing page, dashboard or email. Avoids generic AI-looking design. Do not write UI code before you load this.
- kstack:k-init: Set up kstack in this repo. Use only when the user asks to set up, init or install kstack here. Reads the repo and its git history, backs up and rewrites the agent files, writes kstack.json.
- kstack:k-maintain: ALWAYS use when the user states a convention or rule ("we always", "don't", "use X not Y"), asks to make or change a skill, agent, hook or check, or corrects the same mistake twice. Picks the strongest fix for this repo.
- kstack:k-own-words: ALWAYS use when the user says "in your own words", "bro", "explain like I'm 5", "I don't follow", "what does that mean" or "what do you think I want". Restates their goal, or your last message, in plain human language.
- kstack:k-pr: ALWAYS use when the user asks to open, ship, land or merge a PR. Branch, check, commit, independent review, fix, then a PR that is ready to merge.
- kstack:k-proof: ALWAYS use when you fix a bug, or build or change something that runs or a test, before the first edit. Also when the user asks for proof, a screenshot, a video or a demo. Shows before and after, so a human can check the work from the report alone.
- kstack:k-recall: ALWAYS use when the user asks where they left off, to recall, pick up or resume past work, what was decided or tried before, or names work you have no context for. Rebuilds it from outside this chat (PRs, issues, connected tools, git).
- kstack:k-review: ALWAYS use when the user asks to review, check or audit a diff, branch, PR or changes, and before a PR opens or merges. An independent agent reviews, then you fix the findings. Do not read the diff before you load this.
- kstack:k-ship: ALWAYS use when the user asks to release, deploy, ship to production or promote a branch. Checks that the release is ready, lists the exact release commands, and tells how to verify it.
- kstack:k-web-perf: ALWAYS use when adding or changing a page, its data fetch, a mutation or a loading state in a web UI. Gives instant feedback, skeletons that match the layout, optimistic updates. Not for an API or a job without UI.
</kstack-router>
```
