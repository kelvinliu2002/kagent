---
name: k-ship
description: ALWAYS use when the user asks to release, deploy, ship to production or promote a branch. Checks that the release is ready, lists the exact release commands, and tells how to verify it.
---

# k-ship

1. Read the release steps: `release` in `kstack.json` (`kagent.json` in an older repo: use that file in all steps), else a release skill in `.claude/skills/`, else the CI deploy config.
2. Preflight: the check command passes, CI is green, migrations or data changes are listed.
3. If the release uses a PR, find the open one (for example the release branch into the production branch). If there is none, the command that opens it is the first one in the list of step 4.
4. List the release steps in order, with the exact command and target of each one: deploy, migrations, cache, flags. Name the data that a migration changes. Add the rollback command.
5. Write the smoke test: the main user path, and the logs and errors to look at for 5 minutes.
6. If the steps were not in the config file of step 1, write them to its `release` as a list of commands. If the repo has neither file, create `kstack.json`.
7. The skill ends here. Call the release ready only if all of step 2 passes, else call it blocked and say why. Report: what is in the release, the checks that passed, the list of commands, the smoke test, the links, and that the config file has a new uncommitted list, if you wrote one.
