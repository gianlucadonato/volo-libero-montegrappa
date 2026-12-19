---
type: concept
status: current
summary: Breaking schema changes ship as two PRs: expand (add, write both, read new) then contract (drop the old).
sources:
  - prisma/schema.prisma
verified: 5b1dd75
updated: 2026-12-19
tags: [database]
---
# Expand/contract migrations

## Meaning

A schema change that removes or renames something is split in two deploys:

1. **Expand**: add the new columns/tables, backfill, make the code use them,
   keep the old ones untouched.
2. **Contract**: once the expand release is live and the data checked, drop
   the old columns/tables.

PR titles carry `(expand)` / `(contract)`.

## Why

Migrations are applied by hand ([[deploy-and-rollback]]), so for a while the
running code and the database schema can be from different releases. Each
step must work with both the previous and the next schema, and a rollback to
the previous image must not hit a missing column.

## Related

- [[data-layer]]
- Decision: [[2026-12-11-expand-contract-migrations]] (deploy order per step, and the PR pairs that used it)
