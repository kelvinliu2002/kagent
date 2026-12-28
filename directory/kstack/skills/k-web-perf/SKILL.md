---
name: k-web-perf
description: ALWAYS use when adding or changing a page, its data fetch, a mutation or a loading state in a web UI. Gives instant feedback, skeletons that match the layout, optimistic updates. Not for an API or a job without UI.
---

# k-web-perf

1. Show a visible response to each user action in 100 ms or less. Render the page shell before the data arrives.
2. Every dynamic route has a loading state that mirrors the real layout. No spinner-only states. No layout shift when data arrives.
3. Loading data shows a skeleton, never a blank or `null`.
4. Mutations are optimistic: update the UI at once, reconcile with the server reply, roll back on error. Not for actions that cannot be undone (a payment, a sent message): show a pending state until the server confirms.
5. When you change a layout, update every skeleton that mirrors it in the same change.
6. Check it: throttle the network to Slow 4G in the browser and walk the changed path.
