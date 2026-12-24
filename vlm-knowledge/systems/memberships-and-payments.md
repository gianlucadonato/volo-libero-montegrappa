---
type: system
status: current
summary: Yearly club membership sold through Stripe Checkout or recorded by admins; one grant path, idempotent fulfilment, Flycard coupons.
sources:
  - lib/stripe.ts
  - lib/stripe-fulfilment.ts
  - lib/membership-grant.ts
  - lib/membership-sale.ts
  - lib/membership-year.ts
  - lib/flycard-coupon.ts
  - helpers/isSocio.ts
  - app/api/stripe
  - app/(public)/membership
  - components/PurchaseButton.tsx
  - actions/getMembershipVerification.ts
  - app/(public)/verify
verified: b50d9fe
updated: 2026-12-24
tags: [payments, membership]
---
# Memberships and payments

## What it does

Pilots buy the yearly club membership on `/membership` (Stripe Checkout) or an
admin records a payment by hand (cash, bank transfer, PayPal). The membership
gives access to members-only features and, while valid, a Flycard discount
coupon. See [[membership-year]], [[current-member]], [[flycard-coupon]].

## How it works

- **Price**: one Stripe product and one price for every year, found by the
  lookup key `vlm_membership` (`findMembershipPrice`), never by id, so the
  same code runs in test and live mode. The amount shown on the site is read
  from that price (cached 5 minutes); checkout reads it fresh.
- **What is on sale**: `MEMBERSHIP_YEAR_ON_SALE` (year) and
  `MEMBERSHIP_SALES_OPEN` (on/off) env vars, set by hand in Dokploy. Server-only:
  client components receive the year as a prop.
- **Buying**: `/membership` is open to everyone. The purchase button sends a
  user with a missing onboarding step to that step, which comes back to
  `/membership?checkout=1`. There the button starts the Stripe Checkout by
  itself ([[2026-12-23-membership-page-open-gate-at-purchase]]).
- **Fulfilment**: the Stripe webhook and the success page both call
  `fulfillCheckout` (`lib/stripe-fulfilment.ts`), which is idempotent and
  transactional, so whichever arrives first wins and the other is a no-op.
- **Grant**: `grantMembership` (`lib/membership-grant.ts`) is the only code
  that creates a `user_membership`; admin payments go through `addPayment`,
  which calls it too.
- **Model**: a membership is `(user, year, type)`; `type` is `CLUB`, plus
  `FLYCARD` only on 2025 rows. There is no `membership` table. Each row links
  to the payment that bought it (`payment_id`; null on 2025 Flycard rows).
  Payments carry `payment.year`, which admin stats group by.

- **Card and verification**: the profile shows each card with a QR to
  `/verify/<id>?year=<card year>`, a public page that reports on that card
  only (active, expired or never held); the card and the QR download as PNGs
  ([[2026-12-23-membership-qr-verified-per-card-year]]).

## Invariants

- Never create memberships outside `grantMembership`.
- Never derive the membership year from a date; see [[membership-year]].
- Checkout refuses users who already hold the year on sale, and refuses with
  403 `SALES_CLOSED` when sales are closed (fulfilment of already-paid
  sessions and admin payments still work).

## Operations

- [[open-membership-year]]

## Gotchas

- [[membership-data-traps]]
- [[dates-at-utc-midnight]]

## Decisions

Newest first; add each new decision here.

- [[2026-12-23-membership-qr-verified-per-card-year]]
- [[2026-12-23-membership-page-open-gate-at-purchase]]
- [[2026-12-15-flycard-coupons-linked-to-memberships]]
- [[2026-12-14-retire-member-role-and-lowercase-emails]]
- [[2026-12-14-restrict-user-deletes-on-financial-records]]
- [[2026-12-14-drop-dead-payment-columns]]
- [[2026-12-13-memberships-by-year-and-type]]
- [[2026-12-11-stripe-hosted-checkout-redirect]]
- [[2026-12-11-preview-environment-from-a-branch]]
- [[2026-12-11-one-stripe-price-by-lookup-key]]
- [[2026-12-11-membership-year-on-sale-env-var]]
- [[2026-12-11-membership-sales-open-switch]]
- [[2026-12-11-idempotent-membership-fulfilment]]
- [[2026-11-10-email-send-failures-logged-not-thrown]]
- [[2026-11-09-require-email-verification-and-complete-profile]]
- [[2026-09-23-membership-season-starts-15-december]] (superseded)
- [[2026-09-23-membership-read-from-rows-not-role]]
