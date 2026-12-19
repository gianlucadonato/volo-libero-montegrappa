---
type: gotcha
status: current
summary: The preview database must use Neon's direct URL; Prisma migrations fail through the -pooler host.
sources:
  - scripts/databases.ts
verified: 5b1dd75
updated: 2026-12-19
tags: [infra, database]
---
# Neon pooler breaks migrations

## Symptom

`pnpm preview db:deploy` fails or hangs.

## Cause

`PREVIEW_DATABASE_URL` points at Neon's `-pooler` host. Prisma migrations
need a direct connection.

## What to do

Use the direct (non-pooler) connection string for the preview database.

## Related

- [[deploy-to-preview]], [[deploy-and-environments]]
