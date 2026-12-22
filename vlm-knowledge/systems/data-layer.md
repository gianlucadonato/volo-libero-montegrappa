---
type: system
status: current
summary: PostgreSQL via Prisma 7 (generated client, pg adapter); actions/ and store/ wrap queries; soft deletes; expand/contract migrations.
sources:
  - prisma/schema.prisma
  - lib/prisma.ts
  - actions
  - store
  - schemas
verified: 06ffe29
updated: 2026-12-22
tags: [database]
---
# Data layer

## How it works

- Prisma 7 with the `prisma-client` generator writing to `prisma/generated`.
  Import from `@/prisma/generated/...`, never `@prisma/client`. Connection
  through the `PrismaPg` adapter (`lib/prisma.ts`).
- `actions/` are server data functions (query + shape with Zod from
  `schemas/`); `store/` holds lower-level query helpers. Components and routes
  use these instead of inline Prisma.
- Soft deletes via `deletedAt`; deleting a user is restricted when payments,
  memberships or coupons point at them.
- Local Postgres is pinned to the production major version.

## Practices

- Schema changes that drop or rename go in two PRs: [[expand-contract-migrations]].
- One-off data scripts are run, then deleted, never kept or fixed afterwards.
- Migrations reach production only by hand ([[deploy-and-rollback]]).

## Gotchas

- [[prisma-type-change-drops-column]]

## Decisions

Newest first; add each new decision here.

- [[2026-12-14-soft-delete-and-restore-users]]
- [[2026-12-14-restrict-user-deletes-on-financial-records]]
- [[2026-12-14-local-postgres-pinned-to-production-major]]
- [[2026-12-14-drop-dead-payment-columns]]
- [[2026-12-14-date-columns-for-profile-dates]]
- [[2026-12-13-memberships-by-year-and-type]]
- [[2026-12-11-named-database-targets-for-db-sync]]
- [[2026-12-11-expand-contract-migrations]]
- [[2026-11-08-production-database-through-ssh-tunnel]]
- [[2026-09-30-news-in-the-database-with-blocknote]]
