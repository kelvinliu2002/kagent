---
name: k-maintain
description: ALWAYS use when the user states a convention or rule ("we always", "don't", "use X not Y"), asks to make or change a skill, agent, hook or check, or corrects the same mistake twice. Picks the strongest fix for this repo.
---

# k-maintain

Change how agents behave so the next agent cannot make the mistake.

## 1. Fix at the highest level that works

1. Architecture: one owner per piece of state, one supported way per task. Change only the code that the rule is about.
2. Types: make the bad state impossible to write.
3. Lint or CI check: the error message names the fix.
4. Test: it fails when the behavior breaks.
5. Text: only for a judgment call that no check can catch. One row in the rule table.

Make one fix for each rule. Do not fix old violations. Prove each new check fails on a real violation. Add a row to the rule table: `| Rule | Enforced by |`.

## 2. Skills

- Put them in `.claude/skills/<name>/SKILL.md`. Use only `name` and `description` in the frontmatter (and `disable-model-invocation: true` only for slow, costly or risky skills).
- `description`: trigger words first, "ALWAYS use when ...", 250 characters or less.
- One job per skill. Steps only. No reasons unless a step is confusing without one.
- Test 3 prompts that must load the skill and 1 that must not.
- Add a line for the skill to the `<kstack-router>` (or older `<kagent-router>`) block in `AGENTS.md` if there is one.

## 3. Pick the target

Change this repo: its checks, rule table or `.claude/skills/`. If the rule is right for most repos, say so in the report, so that the user can propose it to the kstack project.

## 4. Report

One line: the change, the check that enforces it.
