---
type: decision
status: accepted
summary: The membership payment button follows the hosted Stripe Checkout URL returned by the server; no Stripe.js and no publishable key in the browser.
date: 2026-12-11
prs: [144, 173]
sources:
  - components/PurchaseButton.tsx
  - app/api/stripe/checkout
verified: 5b1dd75
updated: 2026-12-19
tags: [payments, stripe]
---

# Redirect to the hosted Stripe Checkout URL, without Stripe.js

## Context

The "pay online" button hung forever in production and no Checkout Session was ever created (#144). The client called `loadStripe` with a `NEXT_PUBLIC_STRIPE_PUBLIC_KEY` that was defined nowhere, so it threw before the request; the redirect itself had also been commented out since an earlier refactor.

## Decision

- The server creates the Checkout Session; the button simply navigates to its hosted `url`.
- `@stripe/stripe-js` is removed: the browser needs no Stripe library and no publishable key.
- The checkout API returns only `{ url }`, not the whole session, which carried email and metadata (#173).
- A 403 for unverified email or incomplete profile sends the user to the missing onboarding step; any other failure shows a toast and is reported to PostHog.

## Alternatives considered

- **Keep Stripe.js and add the publishable key to `env.ts` and the build args** — not chosen: the hosted URL already works without it, and it removes one public env var and one dependency.

## Consequences

- There is no client-side Stripe configuration to keep in sync between test and live mode.
- Anything Stripe Elements could do in-page (embedded card form) is not available without bringing Stripe.js back.

## Related

- System: [[memberships-and-payments]]
- [[2026-12-11-idempotent-membership-fulfilment]]
