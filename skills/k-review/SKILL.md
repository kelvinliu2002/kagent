---
name: k-review
description: ALWAYS use when the user asks to review, check or audit a diff, branch, PR or changes, and before a PR opens or merges. An independent agent reviews, then you fix the findings. Do not read the diff before you load this.
---

# k-review

Get an independent view of the change, then act only on what is real.

- Scope: the diff named by the user, or the current branch against its base (`kstack.json` `base`, or `kagent.json` in an older repo, else the default branch), including uncommitted changes.
- Start the `k-reviewer` agent with the scope only. Your own view of the change would steer it.
- Check each finding on the exact case that it describes: same input, path and state. A similar or easier case proves nothing. Reject a finding only when you ran that exact case and it works. If you cannot run it (a race, an attack, lost data, a stuck system), walk it through the code, caller by caller. If each step holds, accept it. If a step does not hold, put it under "not now" and name the step. If you still cannot tell, report it as unverified. Do not reject it.
- A test that cannot fail: repeat the break in a temp copy of the files without `.git`. The test stays green: accept it, and fix the test or delete it.
- New mess: compare it with the pattern that the repo already has. It is real if the repo has a cleaner way.
- Fix what you accepted, and only that: code for a case that does not happen is one more thing to maintain. Run the check command. If the fixes are more than a few lines, review again, until nothing real is left.
- Report what you fixed, what you rejected and why, what is unverified, and what is not worth doing now.
