# kagent-web

For web apps: a performance skill and a browser smoke-test agent. It works alone or together with the `kagent` plugin.

- **k-web-perf** (skill): loads when Claude adds or changes a route, page, data fetch, mutation or loading state. It asks for instant feedback, skeletons that match the layout, and optimistic updates.
- **k-browser-e2e** (agent): walks a user path that you name in a real browser. It reports each step with console errors and failed network requests. It has no edit tools and no shell. It stops before a step that pays, sends a message, publishes, merges, deploys or deletes.

## Try it

- "Add a page that lists the invoices"
- "Make the save button feel instant"
- "Use k-browser-e2e to walk the sign-up path on my local app"

This plugin is only text. It has no hooks, scripts, servers or network calls of its own. The agent uses the browser tools that your Claude session already has, on the app that you name.

Source and issues: https://github.com/kelvinliu2002/kagent
