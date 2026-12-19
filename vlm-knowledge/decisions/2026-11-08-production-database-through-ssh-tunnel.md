---
type: decision
status: accepted
summary: The production database has no public port; scripts reach it through an SSH tunnel to a throwaway socat container, wrapped by pnpm prod <script>.
date: 2026-11-08
prs: [18]
sources:
  - scripts/tunnel.ts
  - scripts/prod.ts
  - scripts/db-sync.ts
  - scripts/databases.ts
verified: 5b1dd75
updated: 2026-12-19
tags: [database, operations, security]
---

# Production database through an SSH tunnel

## Context

The production database has no public port, so production scripts (new XC
edition, migrations, the yearly coupon load) could not reach it from a laptop
(#18).

## Decision

- A database URL whose host has the `ssh:<user@server>/<db-host>` form is opened
  by `scripts/tunnel.ts` as a throwaway socat container on the Dokploy network,
  published on the server's loopback only, plus an SSH port forward. Plain URLs
  pass through.
- `pnpm prod <script> [args]` (`scripts/prod.ts`) runs any package script with
  `DATABASE_URL` pointed at the tunnel, after a confirmation. `.env` cannot
  override it, since `tsx --env-file` and dotenv never replace a variable that
  is already set.
- It refuses `dev`, `build`, `start`, `db:sync` and `db:migrate`
  (`prisma migrate dev` can offer to reset the database).
- `db:sync` accepts the same `ssh:` form.

## Alternatives considered

- **Expose the database port publicly** — the previous state; the database was
  made private and the old direct URLs stopped working.

## Consequences

- Production stays private; operating it needs SSH access to the server.
- Ctrl+C still tears the tunnel and container down.
- The same wrapper later gained a preview target, `pnpm preview`
  ([[2026-12-11-preview-environment-from-a-branch]]).
- Applying migrations to production is a deliberate, confirmed step
  (`pnpm prod db:deploy`).

## Related

- System: [[data-layer]], [[deploy-and-environments]]
- [[2026-10-30-xc-season-october-to-september]]
