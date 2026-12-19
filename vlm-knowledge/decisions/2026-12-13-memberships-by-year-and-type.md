---
type: decision
status: accepted
summary: A membership is a user_membership row identified by (user, year, type CLUB|FLYCARD) and linked to the payment that bought it; the membership catalog table is gone.
date: 2026-12-13
prs: [201, 213]
sources:
  - prisma/schema.prisma
  - lib/membership-grant.ts
  - lib/stripe-fulfilment.ts
  - actions/getUserMembership.ts
  - actions/getMembershipVerification.ts
verified: 5b1dd75
updated: 2026-12-19
tags: [memberships, database]
---

# Memberships by year and type, no membership table

## Context

Each year needed a row in a `membership` catalog table (plus its Stripe IDs) before anything could be sold, and code identified the 2025 Flycard by comparing against its display name. With the year on sale in an env var and one Stripe price for all years, the table carried nothing a membership needed.

## Decision

- `user_membership` has `year`, `type` (`MembershipType`: `CLUB | FLYCARD`) and `payment_id` (unique FK to `payment`). The only unique key is `(userId, year, type)`.
- `grantMembership` takes a year; lookups go by `(userId, year, CLUB)`; checkout metadata carries `year`.
- Flycard filters use `type`, not a name string.
- `payment_id` stays nullable: 2025 Flycard rows share their payment with the club row next to them.
- Rolled out as expand (#201: new columns, backfill, catch-up script) then contract (#213: `type` NOT NULL, drop `membershipId` and the `membership` table; sessions without `year` metadata are no longer memberships).

## Alternatives considered

Not recorded.

## Consequences

- A new year needs no database row; the yearly checklist lost that step.
- `FLYCARD` exists only on 2025 rows; later Flycard benefits are coupons ([[2026-12-15-flycard-coupons-linked-to-memberships]]).
- Adding a new kind of membership means a new `MembershipType` value, not a catalog row.

## Related

- System: [[memberships-and-payments]], [[data-layer]]
- [[2026-12-11-expand-contract-migrations]], [[2026-12-11-one-stripe-price-by-lookup-key]], [[2026-12-11-membership-year-on-sale-env-var]]
