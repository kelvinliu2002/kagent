---
name: k-maintain
description: ALWAYS use when the user states a convention or rule ("we always", "don't", "use X not Y"), asks to make or change a skill, agent, hook or check, or corrects the same mistake twice. Decides kagent PR or repo change.
---

# k-maintain

Change how agents behave so the next agent cannot make the mistake.

## 1. Fix at the highest level that works

1. Architecture: one owner per piece of state, one supported way per task, delete the old way.
2. Types: make the bad state impossible to write.
3. Lint or CI check: the error message names the fix.
4. Test: it fails when the behavior breaks.
5. Text: only for a judgment call that no check can catch. One row in the rule table.

Prove each new check fails on a real violation. Add a row to the rule table: `| Rule | Enforced by |`.

## 2. Skills

- `name` starts with `k-` in kagent. Use only `name` and `description` in the frontmatter (and `disable-model-invocation: true` only for slow, costly or risky skills).
- `description`: trigger words first, "ALWAYS use when ...", 250 characters or less.
- One job per skill. Steps only. No reasons unless a step is confusing without one.
- Add 3 prompts that must load the skill and 1 that must not to `evals/triggers.json` in kagent.

## 3. Pick the target

Ask: is this right for most repos, not only this one?

- Yes: a PR to kagent. Clone the `repository` from `<kagent>/.claude-plugin/plugin.json` to a temp folder, branch, change, run `npm run check`, then land it with k-pr. Remove project names, paths, IDs, keys and chat text first. kagent is public.
- No: change this repo (its checks, rule table or `.claude/skills/`).
- Not sure: change this repo. When the same rule shows up in a second repo, move it to kagent.

`<kagent>` is the folder two levels above this file.

## 4. Install the kagent checks

Only when the user asks for them. Follow part 2 of `<kagent>/skills/k-init/SKILL.md` for the items that the user named. Do not ask again.

## 5. Report

One line: the change, the check that enforces it, and which target you picked and why.
