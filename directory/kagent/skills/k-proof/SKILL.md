---
name: k-proof
description: ALWAYS use when you fix a bug, or build or change something that runs, before the first edit. Also when the user asks for proof, a screenshot, a video or a demo. Shows before and after, so a human can check the work from the report alone.
---

# k-proof

The human must see that it works from your report, without running it. Show the proof and keep working. They check it when they come back.

1. Before the first edit, capture the old state: the bug as it happens, or the screen you are about to change. Too late? Run the old commit in a separate worktree.
2. After the change, do the same steps with the same data at the same size. Pick the smallest capture that proves the claim:
   - One state (layout, text, an error): a screenshot.
   - Steps, motion or timing (a flow, a double click, a loading state): a video of 30 seconds or less, plus a screenshot of its result.
   - Nothing to see (an API, a job, a library, a command): the command and its real output, as text. Never a picture of text.
3. Capture the real app, started the way this repo starts it. Capture only the app, never the desktop. Use test data: no real people, keys or customer records. Everyone can open a file that is attached to a public PR.
4. Make a video that a human can follow: a "Before" or "After" title, a visible pointer, a one second pause after each step, and an end that stays on the result. Playwright 1.59 or later does this with `page.screencast`: `start({ path, size })`, `showChapter`, `showActions`, `stop`. Convert it to H.264 MP4, below 10 MB.
5. Look at each capture before you show it. For a video, look at a sheet of its frames (`ffmpeg -i after.mp4 -vf "fps=1,scale=640:-1,tile=3x3" -frames:v 1 sheet.png`). If it is blank, still loading, on the wrong page, or does not show the claim, capture it again.
6. Show the captures in both places. Do not commit them.
   - Chat: send the files with the file tool of this app. If there is none, embed them or give full paths.
   - PR that the user asked for: put `![what it shows](before.png)` in the body, and a video as `![](after.mp4)` alone in its paragraph. Then `gh pr edit --body-file body.md --attach before.png --attach after.mp4` (gh 2.99 or later) uploads them in place. If gh cannot attach, write in the PR what each capture shows and that the files are in the chat.
7. Give each capture one line: the commit, the action, and what to look at. "Before, a1b2c3d: a double click on Send invite adds Sam twice." Then say what was faked and what the captures do not show.
8. If a later commit changes what a capture shows, capture it again and replace it.

If you cannot capture, say why in one line, and give the exact steps to see it.
