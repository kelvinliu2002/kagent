export const DESCRIPTIONS = {
  kagent: "Universal agent base: skills for design, review, PRs, releases and project rules, and a setup skill that makes them trigger without a /command.",
  "kagent-web": "Skills for web apps: perceived-performance pattern and a browser smoke-test agent.",
}

export const EDITS = {
  "skills/k-design/SKILL.md": [
    [" For motion detail, use emilkowalski/skills if installed.", ""],
    ["\nMore: https://github.com/anthropics/skills/tree/main/skills/frontend-design\n", ""],
  ],
  "skills/k-maintain/SKILL.md": [
    [" Decides kagent PR or repo change.", " Picks the strongest fix for this repo."],
    ["- `name` starts with `k-` in kagent. Use only", "- Put them in `.claude/skills/<name>/SKILL.md`. Use only"],
    ["- Add 3 prompts that must load the skill and 1 that must not to `evals/triggers.json` in kagent.\n", "- Test 3 prompts that must load the skill and 1 that must not.\n- Add a line for the skill to the `<kagent-router>` block in `AGENTS.md` if there is one.\n"],
    [
      /## 3\. Pick the target\n[\s\S]*?(?=## 5\. Report)/,
      "## 3. Pick the target\n\nChange this repo: its checks, rule table or `.claude/skills/`. If the rule is right for most repos, say so in the report, so that the user can propose it to the kagent project.\n\n",
    ],
    ["## 5. Report", "## 4. Report"],
    [", and which target you picked and why.", "."],
  ],
  "skills/k-recall/SKILL.md": [
    ["from outside this chat (past chats, PRs, issues, logs, git).", "from outside this chat (PRs, issues, logs, git)."],
    ["The context lives in two records. The chat history holds what you and the user did and decided. The shared record", "The context lives in two records. The git history holds what was done. The shared record"],
    ["reconstruct it from the transcripts alone.", "reconstruct it from the commits alone. Do not read chat logs on disk."],
    [/Transcripts live in two places[\s\S]*?(?=1\. Classify)/, ""],
    ["One specific prior chat to resume needs no sweep: read that chat, verify it (step 5), and continue. Recall loads working context across recent chats before you act.", "Recall loads working context across recent work before you act."],
    ["Never read another project's transcripts without being asked", "Never read another project without being asked"],
    [/3\. Fan out across the chat history\.[^\n]*/, "3. Read the git history: `git log` of all branches for the window, by topic when there is one, then only the diffs and commit messages that matter. For each thread note the goal, decisions, open ends, reverts, and artifacts (PRs, tickets, branches), each citing the commit."],
    ["in parallel with the chat-history mining", "in parallel with the git history"],
    ["where the chat history and live state are", "where the git history, the user's own PRs and live state are"],
    ['"Done" in a chat is a claim', '"Done" in a comment is a claim'],
    [/ When the answer hinges on what an agent actually did [^\n]*/, ""],
    ["An approval in an old chat covers", "An approval in an old comment covers"],
    ["cite chat findings by session ID and shared-record findings by their source (PR #, ticket ID, chat permalink, error-tracker issue). Never copy chat text into a file, commit, PR, or issue.", "cite each finding by its source (commit, PR #, ticket ID, chat permalink, error-tracker issue)."],
  ],
  "skills/k-init/SKILL.md": [
    ["Reads the repo and its past chats, backs up", "Reads the repo and its git history, backs up"],
    ["`<kagent>` is the folder two levels above this file. Part 1", "Part 1"],
    [
      /2\. Read past chats for this repo\.[\s\S]*?(?=3\. Keep the original safe)/,
      "2. Find the rules that people repeat: read `git log`, reverts and PR review comments. Do not read chat logs. Look for stated conventions (\"we always\", \"don't\", \"use X, not Y\") and repeated corrections. No git repo: use only the rules in the old agent files.\n",
    ],
    [
      /4\. Write `kagent\.json` at the repo root:\n {3}```json\n[\s\S]*?\n {3}```\n/,
      '4. Write `kagent.json` at the repo root: `{ "version": 1, "check": "<the repo\'s own commands, joined with &&>", "base": "<default branch>" }`.\n',
    ],
    ["`check` runs each time an agent stops with changed files.", "k-review, k-pr and k-ship run `check`."],
    ["(vitest: `npx vitest run --changed <base>`, jest: `npx jest --changedSince=<base>`)", "(vitest: `vitest run --changed <base>`, jest: `jest --changedSince=<base>`), through the repo's package manager"],
    ["from the past chats: the ones the user repeated most.", "from step 2: the ones that people repeated most."],
    [
      "and the output of `node <kagent>/hooks/kagent-router.mjs --print <repo>` between `<!-- kagent -->` lines for agents without hooks.",
      "one line \"Run the `check` command in `kagent.json` before you say that a change is done.\" if `kagent.json` has a `check`, and the router block from the end of this file between `<!-- kagent -->` lines.",
    ],
    [
      "`docs/agents/<topic>.md`: `node <kagent>/skills/k-init/split.mjs move AGENTS.md` with a plan on stdin, `{\"docs/agents/billing.md\": [\"## Billing\"]}`. Aim for 4 to 10 files, one for each kind of task. Do not retype the text.",
      "`docs/agents/<topic>.md`. Aim for 4 to 10 files, one for each kind of task. Copy line ranges with a shell command. Do not retype the text.",
    ],
    [
      "Run `node <kagent>/skills/k-init/split.mjs check <old file> AGENTS.md docs/agents/*.md` for each old file. Put back each line it prints,",
      "For each old file, use a shell command to list each line that is in none of `AGENTS.md` and `docs/agents/*.md`. Put back each line it lists,",
    ],
    ["Items 1 and 3 need a git repo: without one, do not show them.", "Item 2 needs a git repo: without one, do not show it."],
    [
      /1\. Kagent checks: no-comments[\s\S]*?4\. Rule checks:/,
      "1. Strict presets: strict lint and TypeScript rules. Old violations are recorded, not fixed.\n2. CI: run `check` on each pull request.\n3. Rule checks:",
    ],
    [/- Kagent checks: copy [^\n]*\n/, ""],
    [
      /- Strict presets, ESLint: [^\n]*\n- Strict presets, TypeScript: [^\n]*\n/,
      "- Strict presets, ESLint: turn on the strict rule sets that the repo's installed plugins have, keep the repo's own plugins and ignores, then run the repo's own ESLint once with `--suppress-all`. It records old violations in `eslint-suppressions.json`. Set a rule that cannot be suppressed to `warn`.\n- Strict presets, TypeScript: turn on `strict`, `noUncheckedIndexedAccess`, `exactOptionalPropertyTypes`, `noImplicitOverride`, `noImplicitReturns`, `noFallthroughCasesInSwitch`, `noUnusedLocals` and `noUnusedParameters`. Set each flag that fails on old code to `false`.\n",
    ],
    ['("Add kagent checks")', '("Add strict checks")'],
    ["the files you changed, the chat sources you used, the rules you added,", "the files you changed, the rules you added,"],
  ],
}

export const ROUTER_APPENDIX = `
## Router block

Copy the text inside the fence word for word. Under "Skills:" also add one line for each skill in the repo's \`.claude/skills/\` and \`.agents/skills/\`, in the form \`- name: description (path)\`, with at most 110 characters of its description.
`
