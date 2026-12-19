---
type: decision
status: accepted
summary: "Is this user a member" is answered only from user_membership rows with a year; the MEMBER role is no longer written or read, and admins are not members by role.
date: 2026-09-23
prs: []
sources:
  - helpers/isSocio.ts
  - lib/membership-year.ts
  - actions/registerToEvent.ts
  - actions/addPayment.ts
verified: 5b1dd75
updated: 2026-12-19
tags: [memberships, auth]
---

# Membership is read from the rows, not the user role

## Context

`user.role = MEMBER` was written when a payment landed and never cleared, so it
carried no year: once someone had paid, they were a "member" forever, and a
large share of the users holding the role had not renewed. `isSocio` also let
`ADMIN` pass regardless, mixing a permission into a question of fact (commit
`ceb686a`, direct to `main`).

## Decision

- `isSocio` (`helpers/isSocio.ts`) looks only at the user's membership rows and
  whether one is valid today (`isMembershipValid`).
- Payment paths (Stripe and admin) stop setting the role; they write the
  membership row, which is what is read.
- Gates that should let admins through say so themselves (for example
  `registerToEvent`), instead of inheriting it from `isSocio`.
- The role describes permissions (`ADMIN`), not membership.

## Alternatives considered

- **Keep using the `MEMBER` role** — rejected: it has no year and is never
  cleared, so it overstates membership.

## Consequences

- Member counts and checks match the membership data exactly.
- New code must not test `role === MEMBER` to mean "current member".
- Membership validity rules later changed (#174), but always through the rows.

## Related

- System: [[memberships-and-payments]], [[auth-and-onboarding]]
- [[2026-09-23-membership-season-starts-15-december]]
- Follow-up: [[2026-12-14-retire-member-role-and-lowercase-emails]]
