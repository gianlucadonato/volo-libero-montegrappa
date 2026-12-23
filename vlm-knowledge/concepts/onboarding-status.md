---
type: concept
status: current
summary: unverified | incomplete | complete: derived from email verification and the required profile fields.
sources:
  - helpers/onboarding.ts
  - lib/onboarding.ts
verified: 821934c
updated: 2026-12-23
tags: [auth]
---
# Onboarding status

## Meaning

Where a signed-up user stands before they can use paid or personal features:
`unverified` (email not confirmed) → `incomplete` (required profile fields
missing) → `complete`.

## In the code

Derived, not stored: `helpers/onboarding.ts` reads the required fields of
`UserFormSchema`. Enforced by `requireOnboardedUser()` (pages),
`assertOnboarded()` / `getOnboardingStatus()` (API and actions). Accounts
created before verification existed verify at their next login; a password
reset also counts as verification.

## Related

- [[auth-and-onboarding]]
- [[2026-12-23-new-accounts-complete-profile-logins-gated-when-needed]]: when each status is asked for
- [[2026-12-23-membership-page-open-gate-at-purchase]]
