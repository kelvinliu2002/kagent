---
name: k-maintain
description: ALWAYS use when the user states a convention or rule ("we always", "don't", "use X not Y"), asks to make or change a skill, agent, hook or check, or corrects the same mistake twice. Decides kstack PR or repo change.
---

# k-maintain

Change how agents behave so the next agent cannot make the mistake.

## Fix at the highest level that works

1. Architecture: one owner per piece of state, one supported way per task, delete the old way.
2. Types: make the bad state impossible to write.
3. Lint or CI check: the error message names the fix.
4. Test: it fails when the behavior breaks.
5. Text: only for a judgment call that no check can catch. One row in the rule table.

Prove each new check fails on a real violation. Add a row to the rule table: `| Rule | Enforced by |`.

A clean base is part of this. Agents work from what is in their context, so a messy pattern spreads into the next output. When a mistake comes from old code that shows the wrong way, clean that code too.

## Skills

- Write the goal, why it matters, and the facts that a model cannot know: paths, tool quirks, hard limits. Leave the steps to the model. A fixed list, count or report format needs a reason. One job per skill.
- `name` starts with `k-` in kstack. Use only `name` and `description` in the frontmatter (and `disable-model-invocation: true` only for slow, costly or risky skills).
- The `description` decides if the skill loads: trigger words first, "ALWAYS use when ...", 250 characters or less.
- Add 3 prompts that must load the skill and 1 that must not to `evals/triggers.json` in kstack: the tests need them.

## Pick the target

Is this right for most repos, not only this one?

- Yes: a PR to kstack. Clone the `repository` from `<kstack>/.claude-plugin/plugin.json` to a temp folder, make the change, run `npm run check`, then land it with k-pr. kstack is public: remove project names, paths, IDs, keys and chat text.
- No, or not sure: change this repo (its checks, rule table or `.claude/skills/`). When the same rule shows up in a second repo, move it to kstack.

`<kstack>` is the folder two levels above this file.

## Install the kstack checks

Only when the user asks for them. Follow part 2 of `<kstack>/skills/k-init/SKILL.md` for the items that the user named. Do not ask again.

## Report

Report the change, the check that enforces it, and which target you picked and why.
