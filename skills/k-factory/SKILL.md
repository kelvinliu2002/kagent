---
name: k-factory
description: Run a whole scoped project to merged PRs without stopping. Works from any tracker (Linear, GitHub, Jira) or a plain task list. Use for /k-factory.
disable-model-invocation: true
---

# k-factory

1. Read the scope from the source the user names: a Linear project, a GitHub milestone or issue list, a Jira epic, or a task list. Use the tracker's connector or CLI if available.
2. Split the work into independent workstreams. Run each in its own git worktree, in parallel, with one subagent per workstream.
3. Each workstream: capture the old state with k-proof, build, run the check command, run k-review, fix, capture the new state, commit, report the capture paths.
4. Merge the workstreams into one integration branch. Run the check command and k-review on the whole diff.
5. Land it with k-pr.
6. Update the tracker: close done items, file new items for scope you found and did not do.
7. Put a decision log in the PR body: each decision, the options, the pick and why. No separate file.
8. Do not stop until done. Stop for a human only for a product choice or a fact only they know.
