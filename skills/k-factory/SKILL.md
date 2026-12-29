---
name: k-factory
description: Run a whole scoped project to merged PRs without stopping. Works from any tracker (Linear, GitHub, Jira) or a plain task list. Use for /k-factory.
disable-model-invocation: true
---

# k-factory

Take a whole scoped project to merged PRs, and come back to the user only when it is done.

- The scope comes from the source the user names: a Linear project, a GitHub milestone or issue list, a Jira epic, or a task list. Use the connector or CLI of the tracker.
- Split the work into independent workstreams. Run them in parallel, each with its own subagent and git worktree, and each with k-proof captures and k-review.
- Merge the workstreams into one integration branch. Run the check command and k-review on the whole diff: problems between workstreams show only there. Then land it with k-pr.
- Keep the tracker true: close what is done, and file the scope you found and did not do.
- Put a decision log in the PR body, so that the user can check the choices you made for them: each decision, the options, the pick and why.
- Stop for a human only for a product choice or a fact only they know.
