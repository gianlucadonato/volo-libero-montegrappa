---
type: decision
status: accepted
summary: Scripts pick databases by name (production, preview, local) mapped to fixed env vars, with guards that never write to production and never copy production into preview.
date: 2026-12-11
prs: [158, 164]
sources:
  - scripts/databases.ts
  - scripts/db-sync.ts
  - scripts/prod.ts
  - README.md
verified: 5b1dd75
updated: 2026-12-19
tags: [database, scripts, environments]
---

# Pick databases by name, with guards

## Context

`pnpm db:sync` was configured through `DB_SYNC_FROM`/`DB_SYNC_TO`. `.env` cannot reference other variables here (neither `tsx --env-file` nor dotenv expand `${VAR}`), so `DB_SYNC_FROM=${PROD_DATABASE_URL}` reached the script literally. #158 let those variables hold the *name* of another variable; the same day #164 replaced the whole scheme.

## Decision

- `scripts/databases.ts` maps `production`, `preview` and `local` to `PRODUCTION_DATABASE_URL`, `PREVIEW_DATABASE_URL` and `LOCAL_DATABASE_URL`. `pnpm prod` / `pnpm preview` use the same map.
- `pnpm db:sync` takes `--db-sync-from` / `--db-sync-to` (default production → local).
- Guards: production is never a target, production is never copied to preview, source and target must differ.

## Alternatives considered

- **Variable aliases inside `DB_SYNC_*` (#158)** — worked, but kept two ad hoc variables; replaced by named targets in #164.

## Consequences

- `PROD_DATABASE_URL` was renamed `PRODUCTION_DATABASE_URL`; old local `.env` files need the rename.
- The preview database stays free of production data by construction.

## Related

- System: [[data-layer]], [[deploy-and-environments]]
