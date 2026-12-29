---
name: k-catchup
description: ALWAYS use when the user says "catch me up", "what happened", "where are we" or "tl;dr", or returns after a long agent run. Explains what changed in THIS chat since their last message and what waits on them. For earlier chats, use k-recall.
---

# Catch up

Catch the user up on what changed in this chat since the last message they wrote before this one, and help them understand each change, not only where it stands. Then lay out every call waiting on them so they can make it from your reply alone. Notifications and subagent results are not their messages. Assume the user remembers their last message and nothing after it. Stay inside this chat: work from other chats is **k-recall**, and only when the user asks for it.

Use [k-own-words](../k-own-words/SKILL.md)'s voice, not its task: plain words, short sentences, no jargon, like one person catching up another. Say what changed for the user, not how you did it. Say "the tests pass", not "CI is green". Leave out hashes, file paths, commands and counts unless the user needs one to act. Call each PR, branch, or agent by a name the user would know, not by a label you invented.

## Gather what changed

Stay read-only until the reply is written. Collect your own work since that message, reports from subagents, and messages from anyone else in this chat. Check the current state of each PR, CI run, or agent this chat touched, and each number you will show. If a number corrects one you gave before, say so.

An action item is a call or step only the user can take, such as a product choice, an approval, an irreversible action, or access you lack. Include any still waiting on the user, even one raised before their last message. Work you can still do yourself is not an action item, and that includes a PR that **k-pr** can review and merge. Never make up a call to fill the reply.

## Write the reply

Open with one short sentence that names what waits on the user, or says nothing does. If nothing happened either, stop there.

Then what happened, in very few words: one line for each thing the user asked for, with what came of it, and whether it is done, still running, failed, or not checked. Write each line the way you would say it out loud: "Search was slow from a missing index", not "Search review: done". Name any bug found and fixed on the way. Never mark something done that still waits on the user. Name the work left that you can do yourself, and if the user cut into running work, go on with it after the reply. Don't wait to be told.

Then the action items, which deserve most of the words. For each one: the call, your pick, what it changes for users, the evidence behind your pick, its risk, and the link. For a call between options, say what each option gets the user and what it costs. When items share a call, write the call once, then list the items, riskiest first. Say what cannot be undone. Write "unknown" for a fact you do not have. Never cut an item to stay short, and never put a count or a link in place of one: the reply alone must be enough to decide.

## Visuals

When something is easier to grasp as a picture than as sentences, show it. Embed the screenshots and videos the work produced. Draw a small diagram for how a change works, a PR stack, or a before and after, and a chart for numbers. A list in boxes is not a picture. Never say a fact twice.

Use only what you already have: do not start an app or a job for a picture. Never invent a number, and never draw or generate a picture of a screen you did not capture. If a visible change has no screenshot, say so and say what changed on screen. In a plain terminal, link the files and draw text diagrams.
