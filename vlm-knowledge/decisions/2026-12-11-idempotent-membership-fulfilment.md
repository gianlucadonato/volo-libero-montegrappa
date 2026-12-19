---
type: decision
status: accepted
summary: grantMembership is the only way to grant a membership; Stripe fulfilment is idempotent per Checkout Session, transactional, and also run by the success page.
date: 2026-12-11
prs: [172, 173]
sources:
  - lib/membership-grant.ts
  - lib/stripe-fulfilment.ts
  - app/api/stripe/webhooks
  - app/api/stripe/checkout
  - app/(public)/membership/success
  - actions/addPayment.ts
verified: 5b1dd75
updated: 2026-12-19
tags: [payments, stripe, memberships]
---

# One idempotent, transactional membership grant

## Context

The Stripe webhook and the admin `addPayment` had separate implementations that disagreed on validity dates and on what to do with no coupon left (#172). Evidence pointed at the webhook running more than once: some members held several Flycard coupons for one payment. `charge.updated`, relied on for receipt data, never arrived for a number of payments. A member paying twice made the webhook fail on every retry. The success page often showed no coupon because the webhook had not landed yet, and a second tab could pay twice (#173).

## Decision

- `grantMembership` (`lib/membership-grant.ts`) is the single path for Stripe and admin grants. Payment, `user_membership` and coupon are written in **one transaction**.
- **Idempotent per Checkout Session**: a unique index on `payment.stripe_checkout_session_id`; a retry or a race returns `already_processed` and writes nothing.
- **Coupons are claimed atomically** (`FOR UPDATE SKIP LOCKED`).
- Year and validity come from the membership paid for, not from whatever year is on sale when a late webhook lands.
- An existing member who pays again: the payment is recorded, nothing else is written, and a warning is logged so someone refunds it.
- The email goes out after commit; a mail failure never fails the grant.
- `fulfillCheckout(sessionId)` re-reads the session from Stripe, grants only when `payment_status === "paid"`, and stores charge id, wallet and receipt URL immediately (expanding `latest_charge`).
- The webhook routes `checkout.session.completed` and `checkout.session.async_payment_succeeded` through it; `async_payment_failed` is logged.
- The success page (`success_url` carries `{CHECKOUT_SESSION_ID}`) fulfils the session itself and shows success only for a paid session of the logged-in user.
- Checkout refuses with 409 `ALREADY_MEMBER` when the user already holds the membership on sale.

## Alternatives considered

- **Rely on `charge.updated` for receipt data** — it did not arrive reliably.
- **Hide the buy button for members only in the UI** — a stale tab could still pay; the API now refuses.

## Consequences

- Never write memberships, payments or coupon claims outside `grantMembership`.
- The live Stripe webhook must be subscribed to the two `async_payment_*` events.
- Double payments still happen in theory (e.g. bank transfer + card); they are logged for a manual refund, not prevented.

## Related

- System: [[memberships-and-payments]]
- [[2026-12-11-stripe-hosted-checkout-redirect]], [[2026-12-11-membership-year-on-sale-env-var]], [[2026-12-15-flycard-coupons-linked-to-memberships]]
