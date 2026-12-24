---
type: decision
status: accepted
summary: Signup requires email verification and then a complete profile; checkout, XC enrollment and event signup refuse users who are unverified or incomplete; legacy accounts verify at next login.
date: 2026-11-09
prs: [23]
sources:
  - auth.ts
  - helpers/onboarding.ts
  - lib/onboarding.ts
  - app/(public)/(protected)/(onboarded)/layout.tsx
  - app/(public)/verify-email/page.tsx
  - app/api/stripe/checkout/route.ts
  - app/api/xc/enroll/route.ts
verified: b50d9fe
updated: 2026-12-24
tags: [auth, onboarding]
---

# Require email verification and a complete profile

## Context

Signing up logged the user in immediately and sent them to the profile form,
but nothing made them finish it. Users could stay registered with only name,
email and password and even reach Stripe checkout without a fiscal code or
address (#23).

## Decision

- better-auth `requireEmailVerification`: signup creates no session; signing in
  unverified is refused and re-sends the link. The link signs the user in and
  lands on `/verify-email`. A successful password reset also verifies.
- `helpers/onboarding.ts` derives `unverified | incomplete | complete` from the
  required fields of the user form schema.
- Pages that need a complete profile live under the `(onboarded)` route group;
  checkout, XC enrollment and event signup return 403 `EMAIL_NOT_VERIFIED` /
  `PROFILE_INCOMPLETE`, and the UI sends the user to the missing step and back.
- **Existing accounts were left unverified on purpose**: everyone confirms the
  address at next login, and invalid addresses drop out. Admins too.

## Alternatives considered

- **Mark legacy accounts as verified** — not done: leaving them unverified makes
  every user confirm their address once, and invalid addresses drop out.
- **Automatic cleanup of unverified accounts** — not done; admins filter and
  decide, and accounts with payments must not be touched.

## Consequences

- No new account reaches payment without a verified email and full profile.
- Admin user lists show a status column; there is no default filter, since
  legacy users are unverified.
- Cancelling an event registration stays allowed for incomplete users.

## Related

- System: [[auth-and-onboarding]], [[memberships-and-payments]], [[xc-montegrappa]], [[events]]
- Refined by [[2026-12-23-new-accounts-complete-profile-logins-gated-when-needed]] and [[2026-12-23-membership-page-open-gate-at-purchase]]
- [[2026-12-24-signup-reveals-existing-email]]
