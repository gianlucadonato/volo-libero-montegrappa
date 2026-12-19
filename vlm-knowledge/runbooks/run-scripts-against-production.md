---
type: runbook
status: current
summary: pnpm prod <script> runs any package script against the private prod database through a temporary SSH tunnel.
sources:
  - scripts/prod.ts
  - scripts/tunnel.ts
  - scripts/databases.ts
verified: 5b1dd75
updated: 2026-12-19
tags: [infra, database]
---
# Run scripts against production

**When:** applying migrations, running a seed or one-off script, browsing
production rows. Full detail and one-time setup: README, "Running scripts
against production".

## Steps

```bash
pnpm prod db:deploy
pnpm prod tsx scripts/<script>.ts
pnpm prod db:studio
pnpm prod db:execute file.sql
```

It asks for confirmation (`--yes` skips) and refuses `dev`, `build`, `start`,
`db:sync`, `db:migrate`. The tunnel closes when the script ends or fails.
`pnpm preview …` does the same against the preview database.

## Rules

- One-off scripts (backfills, data fixes) are run and then **deleted**; if one
  fails, fix it locally for the run rather than opening a PR for it.
- `pnpm db:sync` copies production → local by default; production is never a
  target and never copied to preview.

## Related

- [[deploy-and-environments]], [[data-layer]]
