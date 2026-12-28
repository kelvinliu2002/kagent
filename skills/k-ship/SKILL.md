---
name: k-ship
description: ALWAYS use when the user asks to release, deploy, ship to production or promote a branch. Runs the repo's release steps, verifies the release, and records the steps.
---

# k-ship

1. Read the release steps: `release` in `kstack.json` (`kagent.json` in an older repo: use that file in all steps), else a release skill in `.claude/skills/`, else the CI deploy config.
2. Preflight: the check command passes, CI is green, migrations or data changes are listed.
3. Land the release with k-pr (for example the release branch into the production branch).
4. Run the post-deploy steps (migrations, cache, flags).
5. Smoke test production: the main user path, logs and errors for 5 minutes.
6. If the smoke test fails, roll back with the repo's rollback step, then fix with k-pr.
7. If the steps were not in the config file of step 1, write the steps you used to its `release` as a list of commands. If the repo has neither file, create `kstack.json`.
8. Report: what shipped, the checks that passed, and the links.
