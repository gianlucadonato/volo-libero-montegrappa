---
type: decision
status: accepted
summary: Users can sign in/up with Google and link it from settings; Google is enabled only when both credentials are set, and implicit linking by email also joins unverified local accounts.
date: 2026-12-14
prs: [231]
sources:
  - auth.ts
  - lib/social-providers.ts
  - components/settings/linked-accounts.tsx
  - env.ts
verified: 5b1dd75
updated: 2026-12-19
tags: [auth]
---

# Sign in with Google

## Context

The PR (#231) adds a social sign-in option alongside email/password. Two constraints shaped it: many legacy accounts were still email-unverified ([[auth-and-onboarding]]), and a member's Google address may differ from the one registered with the club.

## Decision

- Google sign-in/sign-up on the login, signup and modal; link/unlink in Settings → Connected accounts.
- Enabled only when `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET` are both set (`lib/social-providers.ts`), read at request time and passed to the client, so toggling needs no rebuild. Both are optional env vars.
- New accounts take first/last name from Google and skip the verification email; they still go through onboarding.
- **Implicit linking by email joins an existing account even if it is not verified** (`requireLocalEmailVerified: false`); better-auth marks it verified as it links.
- Explicit linking from Settings allows a different email (`allowDifferentEmails`). Unlinking the last way in is refused.
- Soft-deleted users are still refused by the session create hook.

## Alternatives considered

- **Apple sign-in** — dropped: needs a paid developer account.
- **Require a verified local email before implicit linking** — rejected because many legacy accounts are unverified and Google vouches for the address.

## Consequences

- Accepted risk: if someone registered an address without proving it, the real owner signing in with Google shares that account (the squatter keeps the password).
- Placeholder Google credentials in an environment show a button that fails; set real ones or unset both.
- The provider list is generic: another provider is a config entry.

## Related

- System: [[auth-and-onboarding]]
- [[2026-12-14-soft-delete-and-restore-users]]
