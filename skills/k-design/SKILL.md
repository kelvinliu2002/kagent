---
name: k-design
description: "ALWAYS use when building or restyling any UI: a page, screen, component, landing page, dashboard or email. Avoids generic AI-looking design. Do not write UI code before you load this."
---

# k-design

The result must look made for this product. Without care, AI design ends in the same few looks.

- The design system of the repo (`DESIGN.md`, tokens, theme, existing components) is the authority, also over this skill. Refine existing UI. Redesign it only when the user asks.
- Decide the look before you write code: colors, type, layout, and the one memorable element. Change each part that would look the same for any other product.
- These are the signs of generic AI design. Use one only if the brief asks for it:
  - identical rounded cards with the same soft grey shadow, one radius on everything
  - gradient washes as decoration
  - cream background with a serif display and a terracotta accent
  - near-black background with one acid green or vermilion accent
  - an ALL-CAPS tracked eyebrow label above every heading
  - one accented word in a headline
  - "01 / 02 / 03" markers on content that is not a sequence
  - fade-and-slide-up on every section, hover motion on every card
  - "→" after every link or button, "A · B · C" meta strings
- Always, without comment: works on mobile, visible keyboard focus, reduced motion respected, contrast AA.
- Motion shows what changed. For motion detail, use emilkowalski/skills if installed.
- Look at a screenshot before you say done, and remove what does not earn its place.

More: https://github.com/anthropics/skills/tree/main/skills/frontend-design
