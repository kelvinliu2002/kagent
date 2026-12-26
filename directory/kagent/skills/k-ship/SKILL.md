---
name: k-ship
description: ALWAYS use when the user asks to release, deploy, ship to production or promote a branch. Checks that the release is ready, lists the exact release commands, and tells how to verify it.
---

# k-ship

1. Read the release steps: `kagent.json` `release`, else a release skill in `.claude/skills/`, else the CI deploy config.
2. Preflight: the check command passes, CI is green, migrations or data changes are listed.
3. Prepare the release PR with k-pr (for example the release branch into the production branch). Use the existing branch as the head of the PR.
4. List the release steps in order, with the exact command and target of each one: deploy, migrations, cache, flags. Name the data that a migration changes. Add the rollback command.
5. Write the smoke test: the main user path, and the logs and errors to look at for 5 minutes.
6. If the steps were not in `kagent.json`, write them to `kagent.json` `release` as a list of commands.
7. The skill ends here, with a release that is ready. Report: what is in the release, the checks that passed, the list of commands, the smoke test, and the links.
