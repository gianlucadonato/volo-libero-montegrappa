---
type: system
status: current
summary: better-auth sign-in (password, Google), email verification and the complete-profile gate in front of paid features.
sources:
  - auth.ts
  - proxy.ts
  - lib/session.ts
  - lib/onboarding.ts
  - helpers/onboarding.ts
  - lib/social-providers.ts
  - app/(public)/verify-email
  - components/forms/signup-form.tsx
  - components/forms/login-form.tsx
  - components/auth
verified: b50d9fe
updated: 2026-12-24
tags: [auth]
---
# Auth and onboarding

## What it does

Accounts, sessions and the two-step gate every pilot passes before they can
pay, enroll or sign up for events: **verified email**, then **complete
profile**. See [[onboarding-status]].

## How it works

- better-auth with the Prisma adapter (`auth.ts`): email/password, Google
  sign-in (`lib/social-providers.ts`), `bearer` plugin for API clients.
- Passwords verify against **both** legacy bcrypt hashes (accounts from the
  old platform) and better-auth hashes, so nobody had to reset on migration.
- `proxy.ts` (Next 16's middleware) only redirects pages; **API routes
  enforce auth themselves** (`auth.api.getSession`) and call
  `assertOnboarded()` where the profile must be complete.
- Soft-deleted users (`deletedAt`) are blocked in a `before` hook.
- Signing up with an email that already has an account (soft-deleted ones
  included) is refused with 422 `USER_ALREADY_EXISTS`, instead of
  better-auth's silent fake success
  ([[2026-12-24-signup-reveals-existing-email]]).
- Server code reads the user via `getSessionUser()` (React `cache`d).

## Where each path ends

Callbacks travel as `?callbackUrl=` (`withCallbackUrl`, only same-origin paths
outside the auth flow are accepted).

- **Email signup**: "check your inbox", then the link, then the profile form,
  then the target (default `/profile`).
- **Google signup**: the profile form, then the target.
- **Login** (password or Google): the target. An unverified email goes through
  `/verify-email` first. An incomplete profile is not asked for here.
- **Login or signup from the purchase dialog**: every path ends on
  `/membership?checkout=1`, which goes on to Stripe (see
  [[memberships-and-payments]]).

Why: [[2026-12-23-new-accounts-complete-profile-logins-gated-when-needed]].

## Invariants

- Signing up creates no session; an unverified sign-in is refused and the link re-sent.
- Pages that need a complete profile live under `app/(public)/(protected)/(onboarded)`
  or call `requireOnboardedUser()`; API routes/actions return 403
  `EMAIL_NOT_VERIFIED` / `PROFILE_INCOMPLETE`.
- Required profile fields come from `UserFormSchema`: changing that schema
  changes who counts as onboarded.
- Roles are `USER | ADMIN`; membership is a fact about memberships, not a role
  (see [[current-member]]).

## Related

- [[memberships-and-payments]], [[events]], [[xc-montegrappa]] are gated by onboarding.

## Gotchas

- [[dates-at-utc-midnight]]

## Decisions

Newest first; add each new decision here.

- [[2026-12-24-signup-reveals-existing-email]]
- [[2026-12-23-new-accounts-complete-profile-logins-gated-when-needed]]
- [[2026-12-23-membership-page-open-gate-at-purchase]]
- [[2026-12-14-soft-delete-and-restore-users]]
- [[2026-12-14-retire-member-role-and-lowercase-emails]]
- [[2026-12-14-remove-public-user-listing-api]]
- [[2026-12-14-photon-address-autocomplete]]
- [[2026-12-14-google-sign-in]]
- [[2026-12-14-date-columns-for-profile-dates]]
- [[2026-12-11-logs-in-posthog-replace-metrics]]
- [[2026-11-10-email-send-failures-logged-not-thrown]]
- [[2026-11-09-require-email-verification-and-complete-profile]]
- [[2026-09-23-membership-read-from-rows-not-role]]
