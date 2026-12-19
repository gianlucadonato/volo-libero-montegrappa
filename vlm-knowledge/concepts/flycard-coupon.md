---
type: concept
status: current
summary: Discount code for the Flycard pass, loaded yearly and handed to new members only while that year's codes are valid.
sources:
  - lib/flycard-coupon.ts
  - lib/membership-grant.ts
verified: 5b1dd75
updated: 2026-12-19
tags: [membership]
---
# Flycard coupon

## Meaning

The Flycard is a local discount pass; the club receives a batch of coupon
codes each year from the issuing consortium and gives one to each new member
in the confirmation email.

## In the code

- `coupon` rows: `year`, `type = 'socio'`, `user_id` empty until assigned,
  `valid_until` (usually 1 March).
- A code is handed out only while it can still be used (`lib/flycard-coupon.ts`):
  whoever joins after the last valid day (a full Italian-time day) gets the
  membership without a code and is told why (`too_late`).
- If codes run out the payment still succeeds; the member is told the club
  will send one (`pending`) and a warning is logged.
- In 2025 the Flycard was a separate `FLYCARD` membership row; that type
  exists only on 2025 rows.

## Related

- [[memberships-and-payments]], [[open-membership-year]]
