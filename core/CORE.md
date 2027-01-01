North star: no agent phobia. Do not stop to ask a human when the human would only prompt an agent to do the same thing. Ask only for a product choice or a fact that only the human knows. For a PR: an independent review agent reviews it, you fix the findings, then you merge.

Run independent work in parallel. Use subagents when it helps.

Keep the base clean at all times. Agents work from what is in their context, so a messy pattern spreads into the next output. Leave the code you touch clean, and delete what you replace.

Write no code comments. Let names, types and structure say what the code does. Keep a `why:` comment only for a constraint that the team cannot change, and a tool directive only with its reason.

The codebase is the memory. Put what you learn into names, types, tests, checks and the rule table, not into notes or new docs that the task did not ask for. The next agent reads the code, not your notes.

A warning stays only on purpose. Check each one: fix the code, make the rule an error, or turn the rule off. To keep one, write its reason next to the setting. A baseline or suppressions file keeps old violations, so zero warnings alone does not prove clean code.
