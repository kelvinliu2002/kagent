# kstack

A universal agent base: eleven skills, an independent code reviewer and a browser test agent. Install it in any repo. Project rules go on top.

**North star: agents do the work.** You get a reviewed PR or a prepared release, and you decide what happens with it.

## What is in it

| Part | What it does |
| --- | --- |
| k-init | Sets up a repo when you ask: writes `kstack.json`, a short `AGENTS.md` with a rule table, and a one-line `CLAUDE.md`. Moves the sections of a large agent file, word for word, to `docs/agents/`. Backs up uncommitted edits. One revert undoes each part. |
| k-maintain | Turns a stated rule or a repeated mistake into a type, lint rule or test. |
| k-recall | Finds where you left off, from PRs, issues and git state. Gives a brief with the next move. |
| k-catchup | Catches you up on the current chat: what changed since your last message, and what waits on you. |
| k-own-words | Says your goal back in its own words, or restates its last message without jargon. Then keeps working. |
| k-design | UI work without generic AI-looking design. |
| k-web-perf | Instant feedback, skeletons that match the layout, and optimistic updates in web UIs. |
| k-proof | Before and after screenshots, a short video or real command output, so that you can check the work without running it. Breaks the code on purpose to prove that new and changed tests can fail. |
| k-review | Starts the independent `k-reviewer` agent, then fixes its findings. |
| k-browser-e2e | Agent: walks a user path that you name in a real browser. Reports each step with console errors and failed network requests. |
| k-pr | Branch, check, review, fix, then a PR that is ready to merge. |
| k-ship | Checks that a release is ready. Lists the release commands, the rollback command and the smoke test. |

k-recall, k-catchup and k-own-words are adapted from pstack by Lauren Tan (MIT, see `LICENSE`).

## Try it

- "Set up kstack in this repo"
- "Where did I leave off?"
- "Catch me up"
- "In your own words, what do I want?"
- "Review this diff"
- "Restyle the settings screen"
- "Use k-browser-e2e to walk the sign-up path on my local app"
- "We always use pnpm here, not npm"

Run "set up kstack" first. It writes the skill list into `AGENTS.md`, so that the skills load without a command.

## What it does on your machine

This plugin is only text. It has no hooks, scripts, servers or network calls of its own, and it does not read your chat history. The skills tell Claude to do these things:

- **k-init** changes the agent files of the repo (`AGENTS.md`, `CLAUDE.md`, `.claude/`, `.agents/`, `docs/agents/`, `kstack.json`), so later sessions in that repo follow the rules in them. It runs only when you ask. It also reads git history and PR comments, runs the lint, typecheck and test commands of the repo, and commits its changes. If you have uncommitted edits in those files, it copies the files to `.kstack-backup/` and commits your edits first, as a separate commit. Then it asks if it must also make the lint and TypeScript config stricter, add a CI job, and add checks for your rules. It does those only if you choose them. At the end the `k-reviewer` agent reads the diff once. In a git repo, the result stays on a local branch, `kstack-init`.
- **k-maintain** loads when you state a rule. It changes the code that the rule is about, types, lint config, CI, tests, rule table or `.claude/skills/` of the repo, so that later sessions follow the rule.
- **k-recall** loads when you ask about earlier work. It reads git history, branches and uncommitted changes, and PRs, issues, CI runs and other sources that you connected (tracker, chat, docs, error tracking). It starts at most 5 subagents that only read. The recall itself changes no files. If you asked to resume the work, Claude then continues with the local work.
- **k-catchup, k-own-words** use the current conversation. k-catchup also checks the state of the PRs, CI runs and agents in it.
- **k-proof** starts the app of the repo and captures only that app, with test data. If there is nothing to see, it records command output. It shows the result in the chat. If you asked for a PR, it also uploads them to that PR with your own `gh`. Everyone can open a file that is attached to a public PR.
- **k-ship** also writes the release steps that it found to `kstack.json`.
- **k-pr, k-ship** use your own `git` and `gh`. k-ship only reads with them. When you ask for a PR, k-pr commits, sends the branch to your remote and opens the PR. It sends its later fixes (CI failures and review comments) to the same PR, at most 3 times. The skills have no merge, deploy or delete step. Your Claude permission settings apply to each command.
- **k-review** starts the `k-reviewer` agent, which has only read tools, at most 3 times.
- **k-browser-e2e** uses the browser tools that your Claude session already has, on the app that you name. It has no edit tools and no shell. It stops before a step that pays, sends a message, publishes, merges, deploys or deletes.
- **k-init, k-review, k-pr, k-ship** run the `check` command from the repo's `kstack.json`, and k-init writes a line into `AGENTS.md` that tells later sessions to run it. That command comes from the repo. A repo from before the rename can have `kagent.json` in place of `kstack.json`: the skills then use that file. Read the file before you use kstack in a repo that you do not trust.

## Source

The repo also has a full version with hooks and scripts. It is a different plugin that does more by itself. Read its README before you install it, and install only one of the two.

Source and issues: https://github.com/kelvinliu2002/kstack
