---
type: gotcha
status: current
summary: Prisma generates DROP + ADD for a column type change, losing the data; hand-edit the migration to ALTER ... USING.
sources:
  - prisma/migrations
verified: 5b1dd75
updated: 2026-12-19
tags: [database]
---
# Prisma column type change drops the data

## Symptom

A migration that changes a column's type (e.g. text → enum) empties the column.

## Cause

`prisma migrate dev` writes the change as drop column + add column.

## What to do

Edit the generated `migration.sql` before committing it: one
`ALTER COLUMN … TYPE … USING …` (see the payment-method and user-role
contract migrations). Review every generated migration for `DROP COLUMN`.

## Related

- [[data-layer]], [[expand-contract-migrations]], [[2026-12-14-drop-dead-payment-columns]]
