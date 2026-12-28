---
name: k-pr
description: ALWAYS use when the user asks to open, ship, land or merge a PR, or when a change is done and ready to land. Branch, check, PR, independent review, fix, merge. No human gate.
---

# k-pr

1. If on the default branch, create a branch.
2. Run the repo's check command (`check` in `kstack.json`, or in `kagent.json` in an older repo). Fix until it passes.
3. Commit in small, ordered commits. Push.
4. Use the open PR of this branch. If there is none, open one. Title: imperative, under 70 characters, the repo's commit style. Body: why, what changed, how it was verified, and the k-proof captures. If the change runs and has no captures yet, run k-proof. Use the repo's PR template if it has one.
5. Run k-review on the PR. Push the fixes.
6. Wait for CI. Fix failures at the root cause. Never skip or disable a test.
7. Merge with the repo's usual merge method. Delete the branch.
8. Stop for a human only for a product choice or a fact only they know. Name it in one line.
9. Report: the PR link, the captures if there are any, the review result, and the merge.
