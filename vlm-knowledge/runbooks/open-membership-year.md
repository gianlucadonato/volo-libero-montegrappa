---
type: runbook
status: current
summary: Yearly: prepare coupons and copy, then set MEMBERSHIP_YEAR_ON_SALE and redeploy when registrations open.
sources:
  - lib/membership-sale.ts
  - lib/stripe.ts
  - lib/flycard-coupon.ts
verified: 5b1dd75
updated: 2026-12-19
tags: [membership, yearly]
---
# Open the membership year

**When:** mid-December, when the club opens registrations for next year.
Full checklist: README, "Membership: new year".

## Steps

1. (Optional, late season) `MEMBERSHIP_SALES_OPEN=false` + redeploy so nobody
   buys the old year by mistake.
2. Stripe price: nothing to do unless the fee changes; then move the
   `vlm_membership` lookup key to a new price, test mode first.
3. Load the year's [[flycard-coupon]] codes with their `valid_until`
   (`pnpm prod db:execute coupons.sql`).
4. Update the Flycard promotion copy in `messages/*.json` only if the terms changed.
5. In Dokploy set `MEMBERSHIP_YEAR_ON_SALE=<year>` (and re-open sales) and
   redeploy; an env change, no rebuild.

## Verify

Buy one end to end: payment row, `user_membership` for the new year, coupon
assigned, email received, `/membership` shows the right year and price,
Stripe webhook delivering.

## Related

- [[memberships-and-payments]], [[membership-year]]
