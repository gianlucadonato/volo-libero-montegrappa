---
type: decision
status: accepted
summary: Deleting a user is refused (ON DELETE RESTRICT) while they own payments, memberships or coupons; the admin who recorded a payment stays SET NULL.
date: 2026-12-14
prs: [217]
sources:
  - prisma/schema.prisma
verified: 5b1dd75
updated: 2026-12-19
tags: [database, payments]
---

# Restrict user deletes on payments, memberships and coupons

## Context

`payment.userId` and `user_membership.userId` cascaded: deleting a user erased their payments. `coupon.userId` was SET NULL, which put a used coupon code back in the pool, where the next member would be handed it (#217). Users are soft-deleted (`deletedAt`) and nothing hard-deleted them, so nothing relied on the cascade.

## Decision

- `payment.userId`, `user_membership.userId` and `coupon.userId` are `ON DELETE RESTRICT`.
- The payment `creator` (the admin who recorded it) stays SET NULL: deleting an admin account should not touch payments they recorded.

## Alternatives considered

- **Anonymise on delete** — not needed: users are soft-deleted, so financial records keep their owner.

## Consequences

- A hard delete of a user with financial records fails at the database. Other relations (XC data) still cascade, so the application must decide hard vs soft delete itself ([[2026-12-14-soft-delete-and-restore-users]]).

## Related

- System: [[data-layer]], [[memberships-and-payments]]
