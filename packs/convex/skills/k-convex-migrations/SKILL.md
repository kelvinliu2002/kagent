---
name: k-convex-migrations
description: "ALWAYS use when a Convex schema change needs a data change: add, run or check a migration, backfill rows, reshape a table. Widen, migrate, narrow."
---

# k-convex-migrations

1. Widen: make the schema accept both the old and the new shape. Deploy.
2. Migrate: add a migration with `@convex-dev/migrations`. One file per migration, numbered, idempotent. Register it in the repo's migration registry. Write its test first.
3. Never rename or delete a shipped migration file or export. Its name is its function path.
4. Deploy never runs migrations by itself. Run them on dev, check the status, then run them on production.
5. Narrow: remove the old shape only after the production status shows done.
