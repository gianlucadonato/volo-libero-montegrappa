---
type: decision
status: accepted
summary: A new account always goes verify email → profile form → where the user was headed (default /profile); an existing account that logs in is asked for a missing profile only by the pages and actions that need it.
date: 2026-12-23
prs: [352]
sources:
  - components/forms/signup-form.tsx
  - components/auth/Signup.tsx
  - components/auth/SocialLogin.tsx
  - app/(public)/verify-email/page.tsx
  - app/(public)/(protected)/profile/edit/page.tsx
verified: 821934c
updated: 2026-12-23
tags: [auth, onboarding]
---

# New accounts complete the profile; logins are gated only when needed

## Context

Issue #324. The verify page forwards to its `callbackUrl` without checking
the profile. Signups started from `/membership`, the login dialog or the
meteo pages carried those pages as callback, so the new account never saw
the profile form. Only signups from a bare `/signup` worked, and only by
accident.

## Decision

- **Email signup**: the link in the verification email points to
  `/verify-email?callbackUrl=/profile/edit?callbackUrl=<target>`. The profile
  form always comes first, then the target. The verify page itself still just
  forwards.
- **Google signup**: a new account goes to the profile form, as before
  (`newUserCallbackURL`). The signup page's default target is `/profile`, not
  the form itself, which used to bring users back to the form after saving.
- **No target**: saving the profile ends on `/profile`. The previous default
  was `/membership`. Issue #324 asked for the membership page, and the author
  chose the profile in conversation.
- **Logins** (password or Google, existing account) go where the user was
  headed. An unverified email is verified first, because sign-in refuses it.
  An incomplete profile is not asked for at login: the `(onboarded)` pages
  and the gated actions (checkout, XC enrollment, event signup) ask for it.

## Alternatives considered

- **One "continue" route that every flow goes through and that always forces
  the next step**: not needed once logins are left ungated. It would also have
  pushed every legacy user with a partial profile into the form at their next
  login.
- **Force the profile form at every login**: rejected by the author. Pilots
  may browse with a partial profile, and the gates catch them when it
  matters.

## Consequences

- An existing account linked by Google with a partial profile is treated as a
  login, not a signup: it is not sent to the form.
- Known gap: the `(protected)` and `(onboarded)` layouts redirect to
  `/verify-email` and `/profile/edit` without a callback, because layouts
  cannot see the URL. After the step the user lands on `/profile` instead of
  the page they opened. Fixing it means passing the path through `proxy.ts`.

## Related

- System: [[auth-and-onboarding]]
- [[onboarding-status]]
- [[2026-11-09-require-email-verification-and-complete-profile]]
- [[2026-12-23-membership-page-open-gate-at-purchase]]
- [[2026-12-14-google-sign-in]]
