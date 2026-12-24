# kagent

A universal agent base: seven skills and an independent code reviewer. Install it in any repo. Project rules go on top.

**North star: no agent phobia.** An agent does not stop for a human when the human would only prompt an agent to do the same thing.

## What is in it

| Part | What it does |
| --- | --- |
| k-init | Sets up a repo when you ask: writes `kagent.json`, a short `AGENTS.md` with a rule table, and a one-line `CLAUDE.md`. Moves the sections of a large agent file, word for word, to `docs/agents/`. Backs up uncommitted edits. One revert undoes each part. |
| k-maintain | Turns a stated rule or a repeated mistake into a type, lint rule or test. |
| k-design | UI work without generic AI-looking design. |
| k-review | Starts the independent `k-reviewer` agent, then fixes its findings. |
| k-pr | Branch, check, PR, review, fix, merge. |
| k-ship | Release steps, smoke test, rollback. |
| k-autopilot | Only when you call it: a whole project from a tracker to merged PRs. |

## Try it

- "Set up kagent in this repo"
- "Review this diff"
- "Restyle the settings screen"
- "We always use pnpm here, not npm"

Run "set up kagent" first. It writes the skill list into `AGENTS.md`, so that the skills load without a command.

## What it does on your machine

This plugin is only text. It has no hooks, scripts, servers or network calls of its own, and it does not read your chat history. The skills tell Claude to do these things:

- **k-init** changes the agent files of the repo (`AGENTS.md`, `CLAUDE.md`, `docs/agents/`, `kagent.json`), so later sessions in that repo follow the rules in them. It runs only when you ask. It also reads git history and PR comments, runs the lint, typecheck and test commands of the repo, and commits its changes. Then it asks if it must also make the lint and TypeScript config stricter, add a CI job, and add checks for your rules. It does those only if you choose them. At the end it lands the changes with k-pr, except when there is no git repo or you had uncommitted edits in those files.
- **k-maintain** loads when you state a rule. It changes the types, lint config, CI, tests, rule table or `.claude/skills/` of the repo, so that later sessions follow the rule.
- **k-ship** also writes the release steps that it used to `kagent.json`.
- **k-pr, k-ship, k-autopilot** use your own `git`, `gh`, tracker and release commands. They can push, merge and deploy without a stop for your approval. Your Claude permission settings still apply.
- **k-init, k-review, k-pr, k-ship, k-autopilot** run the `check` command from the repo's `kagent.json`, and k-init writes a line into `AGENTS.md` that tells later sessions to run it. That command comes from the repo. Read the file before you use kagent in a repo that you do not trust.

## Full version

The full version on GitHub has more parts, which are code: a hook that loads the skill list on the first prompt, a hook that runs `check` when Claude stops, the no-comments and no-prose checks, ready-made strict presets, and a setup that also reads your past chats for the repo. Install one version, not both:

```text
/plugin install kagent --marketplace kelvinliu2002/kagent
```

Source and issues: https://github.com/kelvinliu2002/kagent
