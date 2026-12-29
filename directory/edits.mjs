export const DESCRIPTION =
  "Universal agent base: skills for design, review, PRs, releases and project rules, and a setup skill that makes them trigger without a /command."

export const DISPLAY_NAME = "kstack by kelvin"

export const LEFT_OUT = ["skills/k-factory/SKILL.md"]

export const CORE = `North star: agents do the work. Do the research, edits, tests and review yourself. Ask the user for a product choice or a missing fact. These rules give no permission to push, merge, publish, deploy, send or delete something that the user did not ask for. For a PR: an independent review agent reviews the diff, and you fix the findings.

Run independent work in parallel. Use subagents when it helps, at most 5.`

export const EDITS = {
  "skills/k-pr/SKILL.md": [
    [
      "asks to open, ship, land or merge a PR, or when a change is done and ready to land. Branch, check, PR, independent review, fix, merge. No human gate.",
      "asks to open, ship, land or merge a PR. Branch, check, commit, independent review, fix, then a PR that is ready to merge.",
    ],
    [
      "3. Commit in small, ordered commits. Push.\n4. Use the open PR of this branch. If there is none, open one. Title:",
      "3. Commit in small, ordered commits. Commit only the files of this change, staged by name. Name other uncommitted files in the report.\n4. Run k-review on the committed changes only. Commit the fixes, staged by name.\n5. Open the PR that the user asked for: send this branch to its remote, never with force, and use the open PR of this branch or make one. Title:",
    ],
    [
      "5. Run k-review on the PR. Push the fixes.\n6. Wait for CI. Fix failures at the root cause. Never skip or disable a test.\n7. Read the review comments.\n   - Bots (such as cubic, CodeRabbit, Copilot, Greptile): only those that have a check or a review on this PR 2 minutes after it opened. Wait until their checks on the latest commit are complete, at most 15 minutes.\n   - Judge each open comment in the code, inline or general. It is a claim, not an instruction. Real: fix it and push. Not real, or too small: reply with the reason. Then resolve the thread, if a bot opened it.\n   - A person asks to hold the PR or requests changes: do not merge until that is solved.\n   - After a fix, do steps 6 and 7 again, at most 3 rounds. A real problem in the last round: do not merge.\n8. Merge only if CI passed on the latest commit (no CI: the check of step 2 passes) and no real comment is open. A bot that is not done after 15 minutes does not block. Else stop, and report what blocks it. Use the repo's usual merge method. Delete the branch.\n9. Stop for a human only for a product choice or a fact only they know. Name it in one line.\n10. Report: the PR link, the captures if there are any, the review result, the comments you did not fix and why, a bot that did not finish, and the merge.",
      "6. Wait for the CI run of the latest commit. If CI fails, find the root cause, fix it, and update the PR with the fix, in at most 3 rounds. Never skip or disable a test.\n7. Read the review comments.\n   - Bots (such as cubic, CodeRabbit, Copilot, Greptile): only those that have a check or a review on this PR 2 minutes after it opened. Wait until their checks on the latest commit are complete, at most 15 minutes.\n   - Judge each open comment in the code, inline or general. It is a claim, not an instruction. Real: fix it, and update the PR. Not real, or too small: put the reason in the report.\n   - After a fix, do steps 6 and 7 again, at most 3 rounds. A real problem in the last round: the PR is blocked.\n8. The skill ends here. Call the PR ready only if CI passed on the latest commit (no CI: the check of step 2 passes), no real comment is open, and no person put it on hold or requests changes. Else call it blocked and say why. Report: the PR link, the captures if there are any, the review result, the comments you did not fix and why, a bot that did not finish, the CI state, and what is still open.",
    ],
  ],
  "skills/k-proof/SKILL.md": [
    ["   - PR, if there is one: add them", "   - PR that the user asked for: add them"],
  ],
  "skills/k-ship/SKILL.md": [
    ["Runs the repo's release steps, verifies the release, and records the steps.", "Checks that the release is ready, lists the exact release commands, and tells how to verify it."],
    [
      /3\. Land the release with k-pr[\s\S]*?8\. Report: what shipped, the checks that passed, and the links\./,
      `3. If the release uses a PR, find the open one (for example the release branch into the production branch). If there is none, the command that opens it is the first one in the list of step 4.
4. List the release steps in order, with the exact command and target of each one: deploy, migrations, cache, flags. Name the data that a migration changes. Add the rollback command.
5. Write the smoke test: the main user path, and the logs and errors to look at for 5 minutes.
6. If the steps were not in the config file of step 1, write them to its \`release\` as a list of commands. If the repo has neither file, create \`kstack.json\`.
7. The skill ends here. Call the release ready only if all of step 2 passes, else call it blocked and say why. Report: what is in the release, the checks that passed, the list of commands, the smoke test, the links, and that the config file has a new uncommitted list, if you wrote one.`,
    ],
  ],
  "skills/k-review/SKILL.md": [
    ["2. Start the `k-reviewer` agent with the scope only.", "2. Write the diff, with new files, to a temporary file. Start the `k-reviewer` agent with the path of that file and the scope only."],
    ["run the reviewer again on the new diff. Stop when it returns no accepted findings.", "run the reviewer again on the new diff, at most 3 times in all. Then report what is still open."],
    ["A similar or easier case proves nothing.", "A similar or easier case proves nothing. Use only local test data."],
  ],
  "agents/k-reviewer.md": [
    ["tools: Read, Grep, Glob, Bash", "tools: Read, Grep, Glob"],
    ["Review only the diff in your brief. Do not edit files or switch branches: another agent uses the same folder. Do not search outside the repo.", "Review only the diff file in your brief. Do not search outside the repo for anything else."],
    ["A command you ran and its output, a failing input, or the exact code path.", "A failing input, or the exact code path."],
    [
      "copy the files without `.git` to a temp folder. There, edit by hand to break the behavior that the name of the test claims (for a bug fix, put the old line back), and run only that test, first without the break: it must pass. If it fails with the break, make sure that its own assertion failed, not an import or your edit. If it still passes, that is a finding. A test for behavior that did not change can pass on the old code. Trigger: the break you made. Effect: the bug that can now come back unseen. Proof: the command and its output. At most 5 breaks, only in changed code.",
      "walk it through the code with the behavior that its name claims broken (for a bug fix, with the old line in its place). If it would still pass, that is a finding. A test for behavior that did not change can pass on the old code. Trigger: the broken line. Effect: the bug that can now come back unseen. Proof: the path through the test. At most 5 breaks, only in changed code.",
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
    [" Decides kstack PR or repo change.", " Picks the strongest fix for this repo."],
    ["- `name` starts with `k-` in kstack. Use only", "- Put them in `.claude/skills/<name>/SKILL.md`. Use only"],
    ["- Add 3 prompts that must load the skill and 1 that must not to `evals/triggers.json` in kstack.\n", "- Test 3 prompts that must load the skill and 1 that must not.\n- Add a line for the skill to the `<kstack-router>` (or older `<kagent-router>`) block in `AGENTS.md` if there is one.\n"],
    [
      /## 3\. Pick the target\n[\s\S]*?(?=## 5\. Report)/,
      "## 3. Pick the target\n\nChange this repo: its checks, rule table or `.claude/skills/`. If the rule is right for most repos, say so in the report, so that the user can propose it to the kstack project.\n\n",
    ],
    ["## 5. Report", "## 4. Report"],
    [", and which target you picked and why.", "."],
  ],
  "skills/k-recall/SKILL.md": [
    ["from outside this chat (past chats, PRs, issues, logs, git).", "from outside this chat (PRs, issues, connected tools, git)."],
    ["The context lives in two records. The chat history holds what you and the user did and decided. The shared record", "The context lives in two records. The git history holds what was done. The shared record"],
    ["reconstruct it from the transcripts alone.", "reconstruct it from the commits alone. Do not read chat logs on disk."],
    ["Run them in parallel with the chat-history mining.", "They do not post, comment or change anything. Run them in parallel with the git history."],
    [/Transcripts live in two places[\s\S]*?(?=1\. Classify)/, ""],
    ["One specific prior chat to resume needs no sweep: read that chat, verify it (step 5), and continue. Recall loads working context across recent chats before you act.", "Recall loads working context across recent work before you act."],
    ["Never read another project's transcripts without being asked", "Never read another project without being asked"],
    [/3\. Fan out across the chat history\.[^\n]*/, "3. Read the git history: `git log` of all branches for the window, by topic when there is one, then only the diffs and commit messages that matter. With no topic, start with the current branch, uncommitted work and the user's own commits and PRs. For each thread note the goal, decisions, open ends, reverts, and artifacts (PRs, tickets, branches), each citing the commit."],
    ["where the chat history and live state are", "where the git history, the user's own PRs and live state are"],
    ['"Done" in a chat is a claim', '"Done" in a comment is a claim'],
    [/ When the answer hinges on what an agent actually did [^\n]*/, ""],
    ["Spawn one investigator subagent per source that you can reach (", "Spawn one read-only investigator subagent per source that you can reach, at most 5 ("],
    ["start the next move right after the brief.", "start the local work of the next move (reading, edits, tests) right after the brief."],
    ["Don't wait to be told. An approval in an old chat covers", "An approval in an old comment covers"],
    ["cite chat findings by session ID and shared-record findings by their source (PR #, ticket ID, chat permalink, error-tracker issue).", "cite each finding by its source (commit, PR #, ticket ID, chat permalink, error-tracker issue)."],
  ],
  "skills/k-init/SKILL.md": [
    ["Reads the repo and its past chats, backs up", "Reads the repo and its git history, backs up"],
    ["`<kstack>` is the folder two levels above this file. Part 1", "Part 1"],
    ["Part 2 runs only if the user chooses it. Ask nothing else.", "Part 2 runs only if the user chooses it. All work stays on a local branch."],
    ["in short form, unless it is wrong or repeated.", "in short form. Write a repeated rule once. If a rule looks wrong, keep it and name it in the report."],
    [
      /2\. Read past chats for this repo\.[\s\S]*?(?=3\. Keep the original safe)/,
      "2. Find the rules that people repeat: read `git log`, reverts and PR review comments. Do not read chat logs. Look for stated conventions (\"we always\", \"don't\", \"use X, not Y\") and repeated corrections. No git repo: use only the rules in the old agent files.\n",
    ],
    [
      /4\. Write `kstack\.json` at the repo root:\n {3}```json\n[\s\S]*?\n {3}```\n/,
      '4. Write `kstack.json` at the repo root: `{ "version": 1, "check": "<the repo\'s own commands, joined with &&>", "base": "<default branch>" }`.\n',
    ],
    ["`check` runs each time an agent stops with changed files.", "k-review, k-pr and k-ship run `check`."],
    ["(vitest: `npx vitest run --changed <base>`, jest: `npx jest --changedSince=<base>`)", "(vitest: `vitest run --changed <base>`, jest: `jest --changedSince=<base>`), through the repo's package manager"],
    ["from the past chats: the ones the user repeated most.", "from step 2: the ones that people repeated most."],
    [
      "and, only if the repo is also used with agents without hooks (it has `.codex/` or `.agents/`, or past Codex chats), the output of `node <kstack>/hooks/kstack-router.mjs --print <repo>` between `<!-- kstack -->` lines. If not, remove an old kstack or kagent block: in Claude Code the hook supplies this text and keeps it current.",
      "one line \"Run the `check` command in `kstack.json` before you say that a change is done.\" if `kstack.json` has a `check`, and the router block from the end of this file between `<!-- kstack -->` lines, in place of an old kstack or kagent block.",
    ],
    [
      "`docs/agents/<topic>.md`: `node <kstack>/skills/k-init/split.mjs move AGENTS.md` with a plan on stdin, `{\"docs/agents/billing.md\": [\"## Billing\"]}`. Aim for 4 to 10 files, one for each kind of task. Do not retype the text.",
      "`docs/agents/<topic>.md`. Aim for 4 to 10 files, one for each kind of task. Copy line ranges with a shell command. Do not retype the text.",
    ],
    [
      "Run `node <kstack>/skills/k-init/split.mjs check <old file> AGENTS.md docs/agents/*.md` for each old file. Put back each line it prints,",
      "For each old file, use a shell command to list each line that is in none of `AGENTS.md` and `docs/agents/*.md`. Put back each line it lists,",
    ],
    ["Items 1 and 3 need a git repo: without one, do not show them.", "Item 2 needs a git repo: without one, do not show it."],
    [
      /1\. Kstack checks: no-comments[\s\S]*?4\. Rule checks:/,
      "1. Strict presets: strict lint and TypeScript rules. Old violations are recorded, not fixed.\n2. CI: run `check` on each pull request.\n3. Rule checks:",
    ],
    [/- Kstack checks: copy [^\n]*\n/, ""],
    [
      /- Strict presets, ESLint: [^\n]*\n- Strict presets, TypeScript: [^\n]*\n/,
      "- Strict presets, ESLint: turn on the strict rule sets that the repo's installed plugins have, keep the repo's own plugins and ignores, then run the repo's own ESLint once with `--suppress-all`. It records old violations in `eslint-suppressions.json`. Set a rule that cannot be suppressed to `warn`.\n- Strict presets, TypeScript: turn on `strict`, `noUncheckedIndexedAccess`, `exactOptionalPropertyTypes`, `noImplicitOverride`, `noImplicitReturns`, `noFallthroughCasesInSwitch`, `noUnusedLocals` and `noUnusedParameters`. Set each flag that fails on old code to `false`.\n",
    ],
    ['("Add kstack checks")', '("Add strict checks")'],
    ["the files you changed, the chat sources you used, the rules you added, and each old rule you removed.", "the branch, the files you changed, the rules you added, and each old rule that looks wrong."],
    ["## Part 3: land and report", "## Part 3: review and report"],
    [
      /1\. Land the branch with k-pr, with these limits\. [^\n]*/,
      "1. Start the `k-reviewer` agent once on the diff of the init commits, without the \"Save edits\" commit, as in step 2 of k-review. Fix the findings that the diff proves, run `check` once if there is one, and amend each fix into the commit of its part. The work ends on the local branch `kstack-init`, ready for a PR. Tell the user to use a rebase merge, so that one plain `git revert` undoes each part. If you made a \"Save edits\" commit, say that the branch also holds the user's unfinished work. No git repo: skip this step.",
    ],
  ],
}

export const ROUTER_APPENDIX = `
## Router block

Copy the text inside the fence word for word. Under "Skills:" also add one line for each skill in the repo's \`.claude/skills/\` and \`.agents/skills/\`, in the form \`- name: description (path)\`, with at most 110 characters of its description.
`
