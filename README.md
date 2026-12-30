# kstack

A universal agent base for Claude Code and Codex. Install it first in every repo. Project rules go on top.

**North star: no agent phobia.** An agent does not stop for a human when the human would only prompt an agent to do the same thing.

Status: v0.2.3. Tested with Claude Code. **Codex support is untested.**

## Install (Claude Code)

```bash
claude plugin marketplace add kelvinliu2002/kstack
claude plugin install kstack@kstack
```

If you have kagent, the old name, remove it: `claude plugin marketplace remove kagent`. An update can turn kagent off and not install kstack.

Automatic updates: merge this into `~/.claude/settings.json`. The desktop app turns automatic updates off, so it also needs the `env` line.

```json
{
  "env": { "FORCE_AUTOUPDATE_PLUGINS": "1" },
  "extraKnownMarketplaces": {
    "kstack": { "source": { "source": "github", "repo": "kelvinliu2002/kstack" }, "autoUpdate": true }
  }
}
```

Try a local copy for one session: `claude --plugin-dir <path to your clone>`.

Then, in a repo, say "set up kstack". The hooks of the core plugin do nothing until k-init has run in that repo. The skills and agents are available in every repo where the plugin is enabled.

## Install (Codex, untested)

```bash
codex plugin marketplace add kelvinliu2002/kstack
```

Nobody has tested kstack in Codex yet: not the install command, the manifest or the marketplace format. The Codex plugin has no hooks, so k-init writes the router text into `AGENTS.md` if the repo is used with Codex. That copy does not update by itself. After an update, replace it with the output of `node <path to kstack>/hooks/kstack-router.mjs --print <repo>`.

## What is in it

| Part | What it does |
| --- | --- |
| Router hook | After k-init, on the first prompt of a session (and after `/clear` or compaction), loads `core/CORE.md` and the skill list, so skills trigger without a command. Adds nothing when `CLAUDE.md` already loads this text from the same kstack version. |
| Verify hook | When Claude stops with changed files, runs the repo's `check` command from `kstack.json`. On failure, Claude keeps working. |
| k-init | Sets up a repo: reads the repo and its past chats, writes `kstack.json`, a short `AGENTS.md` and the rule table. Moves the sections of a large agent file, word for word, to `docs/agents/`, and tells the agent when to read each one. Changes agent files only. Then asks once if it must also install the checks, presets and CI. Backs up uncommitted edits. One revert undoes each part. |
| k-maintain | Turns a stated rule or a repeated mistake into a check. Decides kstack PR or repo change. Installs the checks and presets below on request. |
| k-recall | Finds where you left off, from outside the current chat: past chats of the repo, PRs, issues, logs and git state. Gives a brief with the next move. |
| k-catchup | Catches you up on the current chat: what changed since your last message, and what waits on you. |
| k-own-words | Says your goal back in its own words, or restates its last message without jargon. Then keeps working. |
| k-design | UI without generic AI-looking design. |
| k-web-perf | Instant feedback, matching skeletons and optimistic updates in web UIs. |
| k-proof | Before and after captures, in the chat and the PR. Proves that tests can fail. |
| k-review | Independent reviewer agent with fresh context, then fixes. Each finding has a trigger, effect and proof. Finds tests that prove nothing. |
| k-browser-e2e | Agent: walks a user path in a real browser, reports each step with console and network errors. |
| k-pr | Branch, check, PR, review, bot comments, merge. No human gate. |
| k-ship | Release steps, smoke test, rollback. |
| k-factory | Manual: a whole project from any tracker to merged PRs. |
| no-comments | Fails on comments, except tool directives with a reason and `why:` comments. |
| no-prose | Fails on Markdown outside an allowlist, and on a `CLAUDE.md` or `AGENTS.md` over budget. |
| presets | Strict TypeScript and ESLint configs. |

kstack has no rules for one stack (Convex, Supabase and so on). Put those in the repo, or use the plugin of the vendor.

k-recall, k-catchup and k-own-words are adapted from `recall`, `ketchup`, `in-your-own-words` and `bro` in [pstack](https://github.com/cursor/plugins/tree/main/pstack) by Lauren Tan (MIT, see `LICENSE`).

## What kstack runs

All hooks are Node scripts in this repo. They make no network calls.

- **Router hook** (first prompt, `/clear`, compaction): looks for `kstack.json` (or the old `kagent.json`) here, above and one level below. It reads `CLAUDE.md`, `AGENTS.md` and the name and description of the kstack, repo and personal (`~/.claude/skills`) skills. With more than one repo below, it only names the repos and reads no repo skills. It keeps a marker file per session in the plugin data folder.
- **Stop hook** (Claude stops with changed files): runs the `check` command from the `kstack.json` (or `kagent.json`) of the repo that you are in, in a shell. **That command comes from the repo.** Read it before you use kstack with a repo that you do not trust.
- **k-init** (only when you ask): reads the messages you typed in past Claude Code and Codex chats for this repo, from the log files on your machine, to find your rules. No kstack script sends them anywhere. They become part of your Claude session. It also runs the lint, typecheck and test commands of the repo, commits its changes, and lands them with k-pr.
- **k-recall** (when you ask about earlier work, or name work that Claude does not know): reads the past Claude Code and Codex chats of this repo from the same log files, and PRs, issues, CI runs and other connected sources (tracker, chat, docs, error tracking). What it reads becomes part of your Claude session.
- **k-proof** (when Claude fixes, builds or changes something that runs): captures the app of the repo or records command output. If there is a PR, it uploads the captures with `gh`. Files on a public PR are public.
- **k-init, k-pr, k-ship, k-factory, k-maintain**: tell Claude to use your own `git`, `gh`, tracker and release commands. These can push, merge and deploy without a stop for your approval. Your Claude Code permission settings still apply.

## kstack.json

kstack was called kagent before 0.2.0. A repo that has a `kagent.json` works with no change. If both files exist, kstack reads only `kstack.json`.

```json
{
  "version": 1,
  "check": "npm run check",
  "base": "main",
  "comments": { "allow": [], "ignore": [] },
  "prose": { "allow": [], "budget": { "CLAUDE.md": 4000, "AGENTS.md": 4000 } },
  "release": []
}
```

## Develop

```bash
npm run check            # tests, no-comments, no-prose
npm run eval:triggers    # live trigger test, needs the claude CLI
npm run build:directory  # writes directory/kstack
npm run bump 1.2.3       # sets the version in all manifests, then builds directory/
```

Bump the version in every change: Claude Code does not update a plugin whose version is the same.

`directory/kstack` is the text-only version for the Claude plugin directory. It has no hooks and no scripts. `directory/build.mjs` generates it from the main files. Do not edit it by hand.
