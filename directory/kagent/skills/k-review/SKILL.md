---
name: k-review
description: ALWAYS use when the user asks to review, check or audit a diff, branch, PR or changes, and before a PR opens or merges. An independent agent reviews, then you fix the findings. Do not read the diff before you load this.
---

# k-review

1. Scope: the diff named by the user, or the current branch against its base (`kagent.json` `base`, else the default branch), including uncommitted changes.
2. Write the diff, with new files, to a temporary file. Start the `k-reviewer` agent with the path of that file and the scope only. Do not pass your own view of the change.
3. For each finding, reproduce the exact case that it describes: same input, path and state. A similar or easier case proves nothing. Use only local test data. If the case needs a live system or real data, keep it as unverified.
   - The case fails: accept it.
   - You ran that exact case and it works: reject it, with a one-line reason.
   - You cannot reproduce that case: keep it as unverified. Do not reject it.
4. Fix all accepted findings. Fix an unverified finding too if the fix is small and safe. Run the repo's check command.
5. If the fixes changed more than a few lines, run the reviewer again on the new diff, at most 3 times in all. Then report what is still open.
6. Report: accepted and fixed, rejected with the exact case you ran, and unverified with what you could not reproduce.
