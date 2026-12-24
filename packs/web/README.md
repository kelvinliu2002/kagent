# kagent-web

A kagent pack for web apps. Use it together with the `kagent` plugin.

```bash
claude plugin marketplace add kelvinliu2002/kagent
claude plugin install kagent-web@kagent
```

- **k-web-perf** (skill): loads when Claude adds or changes a route, page, data fetch, mutation or loading state. It asks for instant feedback, skeletons that match the layout, and optimistic updates.
- **k-browser-e2e** (agent): walks a user path that you name in a real browser. It reports each step with console errors and failed network requests. It does not edit code.

This pack has no hooks and no scripts. The agent opens only the app that you point it at, with the browser tools that your Claude session already has.
