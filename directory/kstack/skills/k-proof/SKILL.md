---
name: k-proof
description: ALWAYS use when you fix a bug, or build or change something that runs or a test, before the first edit. Also when the user asks for proof, a screenshot, a video or a demo. Shows before and after, so a human can check the work from the report alone.
---

# k-proof

The human must see that it works from your report, without running it. Show the proof and keep working. They check it when they come back.

1. Before the first edit, capture the old state: the bug as it happens, or the screen you are about to change. Too late? Run the old commit in a separate worktree.
2. After the last change, do the same steps with the same data at the same size. Pick the smallest capture that proves the claim:
   - One state (layout, text, an error): a screenshot.
   - Steps, motion or timing (a flow, a double click, a loading state): a video of 30 seconds or less, plus a screenshot of its result.
   - Nothing to see (an API, a job, a library, a command): the command and its real output, as text. Never a picture of text.
3. Break the code to test each test that you added or changed. A test that cannot fail proves nothing.
   - The test that reproduces a bug: put the old line back. Each other test: break the behavior that its name claims (flip the condition, move the boundary, change the returned value). A test for behavior that did not change passes on the old code, and that is correct.
   - Run only the related tests. The test must fail on its own assertion, not on an import or syntax error.
   - Undo the break with the reverse edit, never with `git checkout`, `restore` or `stash`: they also remove your uncommitted work. Run the test again: it passes.
   - The test passes when the behavior that it claims is broken: fix it or delete it. Do not keep it.
   - Report one line for each: "`rejects an expired coupon`: `>=` to `>` -> fails, expected `expired`, got `ok`."
   - The repo has a mutation tool (Stryker, mutmut, cargo-mutants, PIT): run it only on the code that these tests guard. Do not add one.
4. Capture the real app, started the way this repo starts it, on a test backend with test data: no real people, keys or customer records. Fake each service that would charge or send for real. Capture only the app, never the desktop. Save the files in a new temp folder (`mktemp -d`), because other agents can run at the same time. The examples below call it `/tmp/proof`.
5. Make a video that a human can follow: a "Before" or "After" title, a visible pointer, a one second pause after each step, and an end that stays on the result. Playwright 1.61 or later does this with `page.screencast`: `start({ path: "/tmp/proof/after.webm", size })`, `showChapter`, `showActions`, `stop`. Convert it to H.264 MP4, below 10 MB. Without ffmpeg, show the WebM, and take a screenshot after each step for the check in step 6.
6. Look at each capture before you show it. For a video, look at a sheet of its frames (`ffmpeg -y -i /tmp/proof/after.mp4 -vf "fps=1,scale=320:-1,tile=6x5" -frames:v 1 /tmp/proof/sheet.png`). If it is blank, still loading, on the wrong page, or does not show the claim, capture it again.
7. Show the captures in both places. Do not commit them.
   - Chat: send the files with the file tool of this app. If there is none, embed them or give full paths.
   - PR that the user asked for: add them to the current body (`gh pr view --json body -q .body > /tmp/proof/body.md`), do not replace it. Use the same full path in the body and in `--attach`: an image as `![Before: Sam is listed twice](/tmp/proof/before.png)`, a video as `![](/tmp/proof/after.mp4)` alone in its paragraph. Then `gh pr edit --body-file /tmp/proof/body.md --attach /tmp/proof/before.png --attach /tmp/proof/after.mp4` (gh 2.99 or later), with one `--attach` for each file.
   - gh cannot attach: write in the PR what each capture shows and where the files are. If nobody can open them there, say so and give the exact steps to see it.
8. Give each capture one line: the commit, the action, and what to look at. "Before, a1b2c3d: a double click on Send invite adds Sam twice." Then say what was faked and what the captures do not show.
9. If a later commit changes what a capture shows, capture it again and swap its link in the current PR body.

If you cannot capture, say why in one line, and give the exact steps to see it.
