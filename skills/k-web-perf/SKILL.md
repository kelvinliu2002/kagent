---
name: k-web-perf
description: ALWAYS use when adding or changing a page, its data fetch, a mutation or a loading state in a web UI. Gives instant feedback, skeletons that match the layout, optimistic updates. Not for an API or a job without UI.
---

# k-web-perf

The app must feel instant, also on a slow network.

- Each user action gets a visible response in 100 ms or less. The page shell shows before the data arrives.
- A loading state mirrors the real layout: a skeleton, not a spinner, a blank or a layout shift. When a layout changes, its skeletons change with it.
- Mutations are optimistic: update the UI, reconcile with the server reply, roll back on error. Not for actions that cannot be undone (a payment, a sent message): show a pending state until the server confirms.
- Before you say done, walk the changed path in the browser on a throttled network (Slow 4G).
