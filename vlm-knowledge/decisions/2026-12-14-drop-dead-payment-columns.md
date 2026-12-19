---
type: decision
status: accepted
summary: Unused payment/membership columns were dropped and payment_method became a Postgres enum (card | cash | bank_transfer) converted in place; status was dropped rather than turned into an enum.
date: 2026-12-14
prs: [215, 216]
sources:
  - prisma/schema.prisma
  - lib/payment-method.ts
  - actions/addPayment.ts
verified: 5b1dd75
updated: 2026-12-19
tags: [payments, database]
---

# Drop dead payment columns, PaymentMethod enum

## Context

Part of the membership schema cleanup: `payment.slug`, `payment.product`, and `user_membership.code`, `description` and `status` were written but no longer meaningfully read. `payment_method` was free text. `status = disabled` existed only on 2025 Flycard rows, which every view filters out anyway.

## Decision

- Drop those five columns (expand #215, contract #216).
- `status` is **dropped, not converted to an enum**: nothing reads it.
- `payment.payment_method` becomes the `PaymentMethod` enum, converted in place with `USING payment_method::"PaymentMethod"`; a value outside the enum fails the whole migration. `PaymentMethodSchema` is derived from the Prisma enum so the two cannot drift.
- `addPayment` parses its input on the server (a server action is a public endpoint) and admins may record only `cash` and `bank_transfer`.
- Membership rows are named from their year in the UI instead of a stored description.

## Alternatives considered

- **Prisma's generated migration for the type change** — it drops and re-adds the column, losing every value.
- **Turn `status` into an enum** — no reader, so no reason to keep it.

## Consequences

- Wallets like PayPal are recorded via `chargeMethod()` in `lib/stripe.ts` on card payments; a genuinely new method needs an enum migration.

## Related

- System: [[memberships-and-payments]], [[data-layer]]
- [[2026-12-11-expand-contract-migrations]], [[2026-12-13-memberships-by-year-and-type]]
