---
type: decision
status: accepted
summary: Signing up with an email that already has an account is refused with 422 USER_ALREADY_EXISTS instead of better-auth's silent fake success; the form says so and offers to log in, accepting that it reveals which emails are registered.
date: 2026-12-24
prs: [354]
sources:
  - auth.ts
  - components/forms/signup-form.tsx
verified: b50d9fe
updated: 2026-12-24
tags: [auth, privacy]
---

# Signup reveals an existing email

## Context

With `requireEmailVerification` on, better-auth answers a signup for an
already registered email with a **fake success** and sends nothing, so nobody
can learn which addresses have an account. Our form trusted that success:
someone signing up twice landed on "check your inbox" and no email ever came.

## Decision

- A `before` hook in `auth.ts` refuses `/sign-up/email` when the lowercased
  email already exists, soft-deleted accounts included (the address is still
  taken), with 422 `USER_ALREADY_EXISTS`.
- The signup form shows the error under the email field and in a toast with a
  log-in action that keeps the callback. An unverified account gets its link
  re-sent at login; a Google-only account is pointed to a password reset.

## Alternatives considered

- **Keep the fake success** and send an "you already have an account" email
  through better-auth's `onExistingUserSignUp` — hides registrations, but
  leaves the user waiting on their inbox; a clear error is worth more on a
  club site.

## Consequences

- The signup form allows email enumeration, on purpose.
- If that ever matters (abuse, a larger user base), switch to the email
  alternative above rather than removing the hook alone, or the silent
  failure comes back.

## Related

- System: [[auth-and-onboarding]]
- [[2026-11-09-require-email-verification-and-complete-profile]], [[2026-12-14-soft-delete-and-restore-users]]
