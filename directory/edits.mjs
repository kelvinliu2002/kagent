export const DESCRIPTION =
  "Universal agent base: skills for design, review, PRs, releases and project rules, and a setup skill that makes them trigger without a /command."

export const DISPLAY_NAME = "kstack by kelvin"

export const LEFT_OUT = ["skills/k-factory/SKILL.md"]

export const CORE = `North star: agents do the work. Do the research, edits, tests and review yourself. Ask the user for a product choice or a missing fact. These rules give no permission to push, merge, publish, deploy, send or delete something that the user did not ask for. For a PR: an independent review agent reviews the diff, and you fix the findings.

Run independent work in parallel. Use subagents when it helps, at most 5.

Keep the base clean at all times. Agents work from what is in their context, so a messy pattern spreads into the next output. Leave the code you touch clean, and delete what you replace.

Write no code comments. Let names, types and structure say what the code does. Keep a \`why:\` comment only for a constraint that the team cannot change, and a tool directive only with its reason.

The codebase is the memory. Put what you learn into names, types, tests, checks and the rule table, not into notes or new docs that the task did not ask for. The next agent reads the code, not your notes.

A warning stays only after you check it, and only on purpose. For each one: fix the code and make the rule an error, keep an exception with its reason next to it, or turn the rule off with its reason. A baseline or suppressions file keeps old violations, so zero warnings alone does not prove clean code. That file may only get smaller.`

export const EDITS = {
  "skills/k-pr/SKILL.md": [
    [
      "asks to open, ship, land or merge a PR, or when a change is done and ready to land. Branch, check, PR, independent review, fix, merge. No human gate.",
      "asks to open, ship, land or merge a PR. Branch, check, commit, independent review, fix, then a PR that is ready to merge.",
    ],
    ["Get the change from your folder to the default branch, checked by more than its author.", "Get the change from your folder to a PR that is ready to merge, checked by more than its author."],
    ["in small, ordered commits. The check command", "in small, ordered commits. Commit only the files of this change, staged by name, and name other uncommitted files in the report. The check command"],
    ["passes before you push.\n- Use the open PR of this branch, or open one,", "passes before you commit.\n- Run k-review on the committed changes before the PR opens. Commit the fixes, staged by name.\n- Open the PR that the user asked for: send this branch to its remote, never with force, and use the open PR of this branch or make one,"],
    ["- Run k-review on the PR. Push the fixes.\n- Fix CI failures at the root cause.", "- Fix CI failures at the root cause and update the PR, in at most 3 rounds."],
    ["Judge every review comment before you merge, from people", "Judge every review comment on the PR in the same 3 rounds, from people"],
    ["some minutes after a push, sometimes twice", "some minutes after the PR opens or changes, sometimes twice"],
    ["fix what is real, and reply to the rest with the reason. If a person asks to hold the PR, hold it.", "fix what is real, and give the reason for the rest in the report."],
    [
      /- Merge when the latest commit passed CI[\s\S]*and the merge\./,
      "- The skill ends here. Call the PR ready when the latest commit passed CI (no CI: the check command), nothing real is open, and nobody put it on hold, else call it blocked and say why.\n- Report the PR link, the captures, the review result, the comments you did not fix and why, the CI state, and what is still open.",
    ],
  ],
  "skills/k-proof/SKILL.md": [
    ["  - PR, if there is one: add them", "  - PR that the user asked for: add them"],
  ],
  "skills/k-ship/SKILL.md": [
    ["Runs the repo's release steps, verifies the release, and records the steps.", "Checks that the release is ready, lists the exact release commands, and tells how to verify it."],
    ["Get the release to production, prove that it works there, and leave the steps for the next agent.", "Get the release ready, and give the user the exact commands to ship it and to verify it."],
    ["Before you release, the check command", "The release is ready only if the check command"],
    [
      /- Land the release with k-pr[\s\S]*and the links\./,
      `- If the release uses a PR, find the open one (for example the release branch into the production branch). If there is none, the command that opens it comes first in the list.
- List the release steps in order, with the exact command and target of each one: deploy, migrations, cache, flags. Name the data that a migration changes. Add the rollback command.
- Write the smoke test: the main user path, and the logs and errors to look at for some minutes.
- If the config file has no release steps, write them to its \`release\` as a list of commands. If the repo has neither file, create \`kstack.json\`.
- The skill ends here. Call the release ready or blocked, and say why. Report what is in the release, the checks that passed, the commands, the smoke test, the links, and that the config file has a new uncommitted list, if you wrote one.`,
    ],
  ],
  "skills/k-review/SKILL.md": [
    ["Start the `k-reviewer` agent with the scope only.", "Write the diff, with new files, to a temporary file. Start the `k-reviewer` agent with the path of that file and the scope only."],
    ["review again, until nothing real is left.", "review again, at most 3 times in all. Then report what is still open."],
    ["A similar or easier case proves nothing.", "A similar or easier case proves nothing. Use only local test data."],
  ],
  "agents/k-reviewer.md": [
    ["tools: Read, Grep, Glob, Bash", "tools: Read, Grep, Glob"],
    ["Review only the diff in your brief. Do not edit files or switch branches: another agent uses the same folder. Do not search outside the repo.", "Review only the diff file in your brief. Do not search outside the repo for anything else."],
    ["A command you ran and its output, a failing input, or the exact code path.", "A failing input, or the exact code path."],
    [
      "in a temp copy of the files and run it. Leave `.git` out of the copy: in a worktree it still points at the real index. Make sure that the test passes in the copy before the break, and that the copy runs its own code.",
      "in your head, and walk the test through the code.",
    ],
  ],
  "skills/k-catchup/SKILL.md": [
    ["For earlier chats, use k-recall.", "For earlier work, use k-recall."],
    ["work from other chats is **k-recall**, and only when", "earlier work is **k-recall**, and only when"],
    [", and that includes a PR that **k-pr** can review and merge.", "."],
    ["go on with it after the reply. Don't wait to be told.", "go on with it after the reply."],
  ],
  "skills/k-own-words/SKILL.md": [
    ["continue it on that understanding in the same turn,", "continue its local work (reading, edits, tests) on that understanding in the same turn,"],
    [
      `Never end with "is that right?" or wait for a yes. Ask only when a real product choice or a fact that only they know is open, and then ask that one question.`,
      "If a real product choice or a fact that only they know is open, ask that one question.",
    ],
  ],
  "agents/k-browser-e2e.md": [
    ["Walk the path in your brief in a real browser, step by step.", "Walk only the path in your brief in a real browser, step by step. Take at most 30 steps. End the walk before a step that pays, sends a message, publishes, merges, deploys or deletes, and report that step as not run."],
    ["status (pass or fail)", "status (pass, fail or not run)"],
    ['or with "All steps passed."', 'or with the first step that was not run and why, or with "All steps passed."'],
    ["not for unit tests.\n---", "not for unit tests.\ndisallowedTools: Edit, Write, NotebookEdit, Bash, Agent\n---"],
  ],
  "skills/k-design/SKILL.md": [
    [" For motion detail, use emilkowalski/skills if installed.", ""],
    ["\nMore: https://github.com/anthropics/skills/tree/main/skills/frontend-design\n", ""],
  ],
  "skills/k-maintain/SKILL.md": [
    ["one supported way per task, delete the old way.", "one supported way per task. Change only the code that the rule is about."],
    ["Prove each new check fails on a real violation.", "Make one fix for each rule. Do not fix old violations. Prove each new check fails on a real violation."],
    ["clean that code too.", "name that code in the report."],
    [" Decides kstack PR or repo change.", " Picks the strongest fix for this repo."],
    ["- `name` starts with `k-` in kstack. Use only", "- Put them in `.claude/skills/<name>/SKILL.md`. Use only"],
    ["- Add 3 prompts that must load the skill and 1 that must not to `evals/triggers.json` in kstack: the tests need them.\n", "- Test 3 prompts that must load the skill and 1 that must not.\n- Add a line for the skill to the `<kstack-router>` (or older `<kagent-router>`) block in `AGENTS.md` if there is one.\n"],
    [
      /## Pick the target\n[\s\S]*?(?=## Report)/,
      "## Pick the target\n\nChange this repo: its checks, rule table or `.claude/skills/`. If the rule is right for most repos, say so in the report, so that the user can propose it to the kstack project.\n\n",
    ],
    [", and which target you picked and why.", "."],
  ],
  "skills/k-recall/SKILL.md": [
    ["from outside this chat (past chats, PRs, issues, logs, git).", "from outside this chat (PRs, issues, connected tools, git)."],
    ["The chat history holds what you and the user did and decided.", "The git history holds what was done."],
    ["reconstruct it from the transcripts alone.", "reconstruct it from the commits alone. Do not read chat logs on disk."],
    [/Transcripts live in two places[\s\S]*?(?=## Find it)/, ""],
    [" If the user names one chat to resume, read that chat, check it against live state, and continue.", ""],
    ["Never read another project's transcripts without being asked.", "Never read another project without being asked."],
    [/- \*\*Chat history\.\*\*[^\n]*/, "- **Git history.** Read `git log` of all branches for the window, by topic when there is one, then only the diffs and commit messages that matter. With no topic, start with the current branch, uncommitted work and the user's own commits and PRs. Note the goal, decisions, open threads, reverts and artifacts, each with its commit."],
    ["Ask each source you can reach (", "Use read-only subagents when it helps, at most 5. Ask each source you can reach ("],
    ['"Done" in a chat is a claim', '"Done" in a comment is a claim'],
    [/ When the answer hinges on what an agent actually did[^\n]*/, ""],
    ["Cite chat findings by session ID and the rest by source (PR #,", "Cite each finding by its source (commit, PR #,"],
    ["start the next move right after the brief. Don't wait to be told. An approval in an old chat covers", "start the local work of the next move (reading, edits, tests) right after the brief. An approval in an old comment covers"],
  ],
  "skills/k-init/SKILL.md": [
    ["Reads the repo and its past chats, backs up", "Reads the repo and its git history, backs up"],
    [" `<kstack>` is the folder two levels above this file.", ""],
    ["Part 2 runs only if the user chooses it. Ask nothing else.", "Part 2 runs only if the user chooses it. All work stays on a local branch."],
    ["in short form, unless it is wrong or repeated.", "in short form. Write a repeated rule once. If a rule looks wrong, keep it and name it in the report."],
    [
      /\*\*Read past chats for this repo\*\*[\s\S]*?(?=\*\*Keep the original safe)/,
      "**Find the rules that people repeat** in `git log`, reverts and PR review comments: stated conventions (\"we always\", \"don't\", \"use X, not Y\") and repeated corrections. Do not read chat logs. No git repo: use only the rules in the old agent files.\n\n",
    ],
    ["`check` runs each time an agent stops with changed files, so it must", "k-review, k-pr and k-ship run `check`, so it must"],
    ["(vitest: `npx vitest run --changed <base>`, jest: `npx jest --changedSince=<base>`)", "(vitest: `vitest run --changed <base>`, jest: `jest --changedSince=<base>`, through the repo's package manager)"],
    ["Add the few new rules that the user repeated most in the chats.", "Add the few new rules that people repeated most."],
    [
      /The router block: only if the repo[^\n]*/,
      "Also add one line \"Run the `check` command in `kstack.json` before you say that a change is done.\" if `kstack.json` has a `check`, and the router block from the end of this file between `<!-- kstack -->` lines, in place of an old kstack or kagent block.",
    ],
    ["- Move the sections with `node <kstack>/skills/k-init/split.mjs move AGENTS.md` and a plan on stdin, `{\"docs/agents/billing.md\": [\"## Billing\"]}`.", "- Copy line ranges with a shell command. Do not retype the text."],
    [
      "- Run `node <kstack>/skills/k-init/split.mjs check <old file> AGENTS.md docs/agents/*.md` for each old file. Put back each line it prints,",
      "- For each old file, use a shell command to list each line that is in none of `AGENTS.md` and `docs/agents/*.md`. Put back each line it lists,",
    ],
    ["Items 1 and 3 need a git repo: without one, do not show them.", "Item 2 needs a git repo: without one, do not show it."],
    [
      /1\. Kstack checks: no-comments[\s\S]*?4\. Rule checks:/,
      "1. Strict presets: strict lint and TypeScript rules. Old violations are recorded, not fixed.\n2. CI: run `check` on each pull request.\n3. Rule checks:",
    ],
    [/- Kstack checks: copy [^\n]*\n/, ""],
    [
      /- Strict presets, ESLint: [^\n]*\n- Strict presets, TypeScript: [^\n]*\n/,
      "- Strict presets, ESLint: turn on the strict rule sets that the repo's installed plugins have, keep the repo's own plugins and ignores, set each `warn` rule to `error` or `off` with its reason, then run the repo's own ESLint once with `--suppress-all` (ESLint 9.24 or later). It records old violations in `eslint-suppressions.json`. Run ESLint with `--max-warnings 0` in `check`. When old code is fixed, `--prune-suppressions` makes the file smaller. Set `linterOptions.reportUnusedDisableDirectives` to `error`, and remove old unused disable comments with `--fix --fix-type directive`. Name each rule that you turned off in the report.\n- Strict presets, TypeScript: turn on `strict`, `noUncheckedIndexedAccess`, `exactOptionalPropertyTypes`, `noImplicitOverride`, `noImplicitReturns`, `noFallthroughCasesInSwitch`, `noUnusedLocals` and `noUnusedParameters`. Set each flag that fails on old code to `false`.\n",
    ],
    ['("Add kstack checks")', '("Add strict checks")'],
    ["the files you changed, the chat sources you used, the rules you added, and each old rule you removed.", "the branch, the files you changed, the rules you added, and each old rule that looks wrong."],
    ["## Part 3: land and report", "## Part 3: review and report"],
    [
      /Land the branch with k-pr, with these limits\. [^\n]*/,
      "Start the `k-reviewer` agent once on the diff of the init commits, without the \"Save edits\" commit, the way k-review does. Fix the findings that the diff proves, run `check` once if there is one, and amend each fix into the commit of its part. The work ends on the local branch `kstack-init`, ready for a PR. Tell the user to use a rebase merge, so that one plain `git revert` undoes each part. If you made a \"Save edits\" commit, say that the branch also holds the user's unfinished work. No git repo: skip the review.",
    ],
  ],
}

export const ROUTER_APPENDIX = `
## Router block

Copy the text inside the fence word for word. Under "Skills:" also add one line for each skill in the repo's \`.claude/skills/\` and \`.agents/skills/\`, in the form \`- name: description (path)\`, with at most 110 characters of its description.
`
