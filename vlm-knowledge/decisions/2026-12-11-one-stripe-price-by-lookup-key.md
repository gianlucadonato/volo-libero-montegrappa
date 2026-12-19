---
type: decision
status: accepted
summary: One Stripe product and price serve every membership year, found by the lookup key vlm_membership; the amount shown and charged comes from that price.
date: 2026-12-11
prs: [183]
sources:
  - lib/stripe.ts
  - app/api/stripe/checkout
  - actions/addPayment.ts
verified: 5b1dd75
updated: 2026-12-19
tags: [payments, stripe, memberships]
---

# One Stripe price for all years, found by lookup key

## Context

Price IDs differ between Stripe test and live mode, so a price ID stored on the `membership` row worked in only one mode and broke the test checkout on preview (#183). Creating a product and price every year was unnecessary since the fee rarely changes, and the amount lived in two places (a `MEMBERSHIP_PRICE` constant and Stripe).

## Decision

- One product and one active price, found by lookup key `vlm_membership` (`findMembershipPrice()` in `lib/stripe.ts`). The checkout names the year itself (submit message and `payment_intent_data.description`).
- `MEMBERSHIP_PRICE` is removed. `/membership` and the bank transfer dialog show the Stripe amount (`membershipPriceForDisplay()`, cached 5 minutes; the page still renders if Stripe fails). `addPayment` records the Stripe amount read on the server, not from the form.
- When the fee changes, move the lookup key to a new price.

## Alternatives considered

- **Price ID per year stored in the database** — mode-specific IDs and yearly Stripe work.

## Consequences

- A new year needs no Stripe setup. The same code works in test and live mode as long as both have an active price with the key.
- If no active price carries the key, checkout logs it and returns 500.
- The old `stripe_product_id`/`stripe_price_id` columns went away with the `membership` table ([[2026-12-13-memberships-by-year-and-type]]).

## Related

- System: [[memberships-and-payments]]
