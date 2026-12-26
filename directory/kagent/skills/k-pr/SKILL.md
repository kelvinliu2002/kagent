---
name: k-pr
description: ALWAYS use when the user asks to open, ship, land or merge a PR. Branch, check, commit, independent review, fix, then a PR that is ready to merge.
---

# k-pr

1. If on the default branch, create a branch.
2. Run the repo's check command (`kagent.json` `check`). Fix until it passes.
3. Commit in small, ordered commits.
4. Run k-review on the branch. Commit the fixes.
5. Use the open PR of this branch. If there is none, open one. Title: imperative, under 70 characters, the repo's commit style. Body: why, what changed, how it was verified. Use the repo's PR template if it has one.
6. Read the CI result. If CI fails, find the root cause and fix it on the branch, in at most 3 rounds. Never skip or disable a test.
7. The skill ends here, with a PR that is ready. Report: the PR link, the review result, the CI state, and what is still open.
