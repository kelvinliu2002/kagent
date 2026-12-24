# kagent-convex

A kagent pack for Convex backends. Use it together with the `kagent` plugin.

```bash
claude plugin marketplace add kelvinliu2002/kagent
claude plugin install kagent-convex@kagent
```

- **k-convex-migrations** (skill): loads when a Convex schema change needs a data change. It uses the widen, migrate, narrow order.
- **Guidance hook**: before the first edit of a file in a `convex/` folder in each session, a local Node script gives Claude a short reminder: read the Convex guidelines file of the repo, and use the migrations skill.

The hook reads only the path of the edited file. It keeps a small marker file for each session in the plugin data folder. It makes no network calls. Claude can run migrations with your own Convex tools when you ask for them.
