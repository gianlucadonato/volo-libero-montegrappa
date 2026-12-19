---
type: gotcha
status: current
summary: Historical membership/payment data quirks that break naive counts: per-product rows, the old MEMBER role, unreliable payment.product.
sources:
  - prisma/schema.prisma
  - lib/admin-dashboard.ts
verified: 5b1dd75
updated: 2026-12-19
tags: [membership, data]
---
# Membership data traps

## Symptom

Member or payment counts for past years come out wrong (typically doubled
for 2025).

## Cause

- 2025 has one `user_membership` row per **product** (`CLUB` and `FLYCARD`),
  so the same person appears twice.
- The old `MEMBER` role was a current-state flag that matched no year (now removed).
- `payment.product` is unreliable on old rows: null, or two ids joined by `;` or `,`.

## What to do

- Count members by distinct `userId` per year, and only `CLUB` rows.
- Group by `user_membership.year` / `payment.year` ([[membership-year]]).
- Never derive anything from `payment.product` for old rows.

## Related

- [[memberships-and-payments]]
