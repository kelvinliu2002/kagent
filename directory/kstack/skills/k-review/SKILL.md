---
name: k-review
description: ALWAYS use when the user asks to review, check or audit a diff, branch, PR or changes, and before a PR opens or merges. An independent agent reviews, then you fix the findings. Do not read the diff before you load this.
---

# k-review

1. Scope: the diff named by the user, or the current branch against its base (`kstack.json` `base`, or `kagent.json` in an older repo, else the default branch), including uncommitted changes.
2. Write the diff, with new files, to a temporary file. Start the `k-reviewer` agent with the path of that file and the scope only. Do not pass your own view of the change.
3. For each finding, reproduce the exact case that it describes: same input, path and state. A similar or easier case proves nothing. Use only local test data.
   - The case fails: accept it.
   - You ran that exact case and it works: reject it, with a one-line reason.
   - The finding is a test that cannot fail: copy the files without `.git` to a temp folder, make the same break there, and run that test. Make sure that the copy tests its own code: a syntax error in the broken file must make the test fail. With the break it still passes, and the break violates what the name of the test claims: accept it, and fix the test or delete it.
   - You cannot run that case (a race, an attack, lost data, a stuck system, a burned one-time resource): walk its trigger and its effect through the code, caller by caller. Each step holds: accept it. A step does not hold: move it to "not now", and name the step. You cannot tell: keep it as unverified. Do not reject it.
4. Fix all accepted findings. Do not fix what is unverified or "not now": code for a case that does not happen is one more thing to maintain. Run the repo's check command.
5. If the fixes changed more than a few lines, run the reviewer again on the new diff, at most 3 times in all. Then report what is still open. "Not now" does not start a new round.
6. Report: accepted and fixed, rejected with the exact case you ran, unverified with what you could not reproduce, and "not now" in one line each.
