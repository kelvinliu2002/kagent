# kagent

A universal agent base: ten skills and an independent code reviewer. Install it in any repo. Project rules go on top.

**North star: no agent phobia.** An agent does not stop for a human when the human would only prompt an agent to do the same thing.

## What is in it

| Part | What it does |
| --- | --- |
| k-init | Sets up a repo when you ask: writes `kagent.json`, a short `AGENTS.md` with a rule table, and a one-line `CLAUDE.md`. Moves the sections of a large agent file, word for word, to `docs/agents/`. Backs up uncommitted edits. One revert undoes each part. |
| k-maintain | Turns a stated rule or a repeated mistake into a type, lint rule or test. |
| k-recall | Finds where you left off, from PRs, issues and git state. Gives a brief with the next move. |
| k-catchup | Catches you up on the current chat: what changed since your last message, and what waits on you. |
| k-own-words | Says your goal back in its own words, or restates its last message without jargon. Then keeps working. |
| k-design | UI work without generic AI-looking design. |
| k-review | Starts the independent `k-reviewer` agent, then fixes its findings. |
| k-pr | Branch, check, PR, review, fix, merge. |
| k-ship | Release steps, smoke test, rollback. |
| k-autopilot | Only when you call it: a whole project from a tracker to merged PRs. |

k-recall, k-catchup and k-own-words are adapted from pstack by Lauren Tan (MIT, see `LICENSE`).

## Try it

- "Set up kagent in this repo"
- "Where did I leave off?"
- "Catch me up"
- "In your own words, what do I want?"
- "Review this diff"
- "Restyle the settings screen"
- "We always use pnpm here, not npm"

Run "set up kagent" first. It writes the skill list into `AGENTS.md`, so that the skills load without a command.

## What it does on your machine

This plugin is only text. It has no hooks, scripts, servers or network calls of its own, and it does not read your chat history. The skills tell Claude to do these things:

- **k-init** changes the agent files of the repo (`AGENTS.md`, `CLAUDE.md`, `docs/agents/`, `kagent.json`), so later sessions in that repo follow the rules in them. It runs only when you ask. It also reads git history and PR comments, runs the lint, typecheck and test commands of the repo, and commits its changes. Then it asks if it must also make the lint and TypeScript config stricter, add a CI job, and add checks for your rules. It does those only if you choose them. At the end it lands the changes with k-pr, except when there is no git repo or you had uncommitted edits in those files.
- **k-maintain** loads when you state a rule. It changes the types, lint config, CI, tests, rule table or `.claude/skills/` of the repo, so that later sessions follow the rule.
- **k-recall** loads when you ask about earlier work. It reads git history, branches and uncommitted changes, and PRs, issues, CI runs and other sources that you connected (tracker, chat, docs, error tracking). It changes no files. If you asked to resume the work, Claude then continues with it.
- **k-catchup, k-own-words** use the current conversation. k-catchup also checks the state of the PRs, CI runs and agents in it.
- **k-ship** also writes the release steps that it used to `kagent.json`.
- **k-pr, k-ship, k-autopilot** use your own `git`, `gh`, tracker and release commands. They can push, merge and deploy without a stop for your approval. Your Claude permission settings still apply.
- **k-init, k-review, k-pr, k-ship, k-autopilot** run the `check` command from the repo's `kagent.json`, and k-init writes a line into `AGENTS.md` that tells later sessions to run it. That command comes from the repo. Read the file before you use kagent in a repo that you do not trust.

## Full version

The full version on GitHub has more parts, which are code: a hook that loads the skill list on the first prompt, a hook that runs `check` when Claude stops, the no-comments and no-prose checks, ready-made strict presets, and a setup and a k-recall that also read your past chats for the repo. Install one version, not both:

```text
/plugin install kagent --marketplace kelvinliu2002/kagent
```

Source and issues: https://github.com/kelvinliu2002/kagent
