---
type: decision
status: accepted
summary: Schema changes that the running version would trip on ship as an expand PR and a contract PR, with an explicit deploy/migrate order in each PR.
date: 2026-12-11
prs: [174, 178, 201, 213, 215, 216, 220, 223, 222, 226]
sources:
  - prisma/migrations
  - prisma/schema.prisma
verified: 5b1dd75
updated: 2026-12-19
tags: [database, migrations, deploy]
---

# Expand/contract migrations

## Context

Migrations are applied by hand (`pnpm prod db:deploy`) while the previous image keeps serving traffic, so for a while old code runs on the new schema or new code on the old one. Adding `payment.year` as NOT NULL in one step would have broken inserts by the running version (raised in review of #174, done in #178). The membership schema cleanup then touched tables every request reads.

## Decision

Split breaking schema changes into two PRs:

1. **Expand**: add the new column/table/enum value as nullable or unused, backfill it, and make the code write both (or stop reading the old thing). Apply the migration **before or after** the deploy; the old version must keep working on it.
2. **Contract**: drop the old column/table/value or add NOT NULL. **Deploy first, then migrate**, because the expand version still selects what gets dropped.

Each PR states its deploy order. Where the old version may write rows between migration and deploy, a catch-up script runs right after the deploy and is deleted afterwards. Contract migrations re-run the backfill rule before tightening, so a gap fails the migration instead of corrupting data. Prefer in-place conversions (`USING col::"Enum"`) over Prisma's generated drop-and-add, which loses data.

## Alternatives considered

- **Single-step migrations** — break the version running during the rollout.

## Consequences

- Two PRs and two deploys per breaking change; the expand PR must be live in production before the contract PR is deployed.
- Migration folder timestamps are chosen for ordering (they may be ahead of the merge date) so that independent expand/contract pairs sort correctly (#223).

Applied in: `payment.year` (#174/#178), [[2026-12-13-memberships-by-year-and-type]] (#201/#213), [[2026-12-14-drop-dead-payment-columns]] (#215/#216), [[2026-12-14-retire-member-role-and-lowercase-emails]] (#220/#223), [[2026-12-14-date-columns-for-profile-dates]] (#222/#226).

## Related

- System: [[data-layer]], [[deploy-and-environments]]
