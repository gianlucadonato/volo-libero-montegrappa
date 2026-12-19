---
type: decision
status: accepted
summary: MEMBERSHIP_SALES_OPEN=false closes membership sales between seasons (checkout 403 SALES_CLOSED) without affecting fulfilment of paid sessions or admin payments.
date: 2026-12-11
prs: [180]
sources:
  - lib/membership-sale.ts
  - app/api/stripe/checkout
  - app/(public)/membership
  - env.ts
verified: 5b1dd75
updated: 2026-12-19
tags: [memberships, configuration]
---

# MEMBERSHIP_SALES_OPEN to close sales between seasons

## Context

Between seasons the year on sale is still the old one, and nothing stopped a member from buying it again by mistake (#180).

## Decision

- Optional env var `MEMBERSHIP_SALES_OPEN`, open by default (deploying it changed nothing). Read by `membershipSalesOpen()`.
- With `false`: `/membership` shows a closed notice and disables both buttons; the checkout API refuses with 403 `SALES_CLOSED`, checked before onboarding, so a stale tab cannot buy either.
- **Not affected**: fulfilment of sessions already paid (webhook and success page) and payments recorded by admins.

## Alternatives considered

Not recorded.

## Consequences

- The yearly cycle is two env switches: close sales at season end, then set the new `MEMBERSHIP_YEAR_ON_SALE` and reopen.
- UI that offers buying (renew links, buy boxes on the profile) must check `membershipSalesOpen()`.

## Related

- System: [[memberships-and-payments]]
- [[2026-12-11-membership-year-on-sale-env-var]]
