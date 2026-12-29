---
name: k-ship
description: ALWAYS use when the user asks to release, deploy, ship to production or promote a branch. Checks that the release is ready, lists the exact release commands, and tells how to verify it.
---

# k-ship

Get the release ready, and give the user the exact commands to ship it and to verify it.

- The release steps are in `release` in `kstack.json` (`kagent.json` in an older repo), else in a release skill in `.claude/skills/`, else in the CI deploy config.
- The release is ready only if the check command and CI pass, and you know each migration, each data change and the way back.
- If the release uses a PR, find the open one (for example the release branch into the production branch). If there is none, the command that opens it comes first in the list.
- List the release steps in order, with the exact command and target of each one: deploy, migrations, cache, flags. Name the data that a migration changes. Add the rollback command.
- Write the smoke test: the main user path, and the logs and errors to look at for some minutes.
- If the config file has no release steps, write them to its `release` as a list of commands. If the repo has neither file, create `kstack.json`.
- The skill ends here. Call the release ready or blocked, and say why. Report what is in the release, the checks that passed, the commands, the smoke test, the links, and that the config file has a new uncommitted list, if you wrote one.
