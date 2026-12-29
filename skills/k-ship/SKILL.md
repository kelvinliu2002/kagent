---
name: k-ship
description: ALWAYS use when the user asks to release, deploy, ship to production or promote a branch. Runs the repo's release steps, verifies the release, and records the steps.
---

# k-ship

Get the release to production, prove that it works there, and leave the steps for the next agent.

- The release steps are in `release` in `kstack.json` (`kagent.json` in an older repo), else in a release skill in `.claude/skills/`, else in the CI deploy config.
- Before you release, the check command and CI pass, and you know each migration, each data change and the way back.
- Land the release with k-pr (for example the release branch into the production branch). Then run the post-deploy steps: migrations, cache, flags.
- Walk the main user path in production and watch the logs and errors for some minutes. If it is broken, roll back first, then fix it with k-pr.
- If the config file has no release steps, write the ones you used to its `release` as a list of commands. If the repo has neither file, create `kstack.json`.
- Report what shipped, the checks that passed, and the links.
