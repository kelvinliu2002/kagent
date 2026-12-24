---
name: k-design
description: "ALWAYS use when building or restyling any UI: a page, screen, component, landing page, dashboard or email. Avoids generic AI-looking design. Do not write UI code before you load this."
---

# k-design

1. Read the repo's design system first (`DESIGN.md`, tokens, theme, existing components). Its rules win over this skill. Existing UI is the authority. Refine it, do not replace it, unless the user asks for a redesign.
2. Before code, write a short plan in your reply: 4 to 6 named colors (hex), typefaces and their roles, a layout sketch, and the one memorable element. Change any part that would look the same for any other product.
3. Do not use these defaults unless the brief asks for them:
   - identical rounded cards with the same soft grey shadow, one radius on everything
   - gradient washes as decoration
   - cream background with a serif display and a terracotta accent
   - near-black background with one acid green or vermilion accent
   - an ALL-CAPS tracked eyebrow label above every heading
   - one accented word in a headline
   - "01 / 02 / 03" markers on content that is not a sequence
   - fade-and-slide-up on every section, hover motion on every card
   - "→" after every link or button, "A · B · C" meta strings
4. Quality floor without comment: responsive to mobile, visible keyboard focus, reduced motion respected, contrast AA.
5. Motion: only to show what changed after a user action, plus at most one orchestrated moment. For motion detail, use emilkowalski/skills if installed.
6. Take a screenshot. Critique it against step 3. Remove one decoration. Then say done.

More: https://github.com/anthropics/skills/tree/main/skills/frontend-design
