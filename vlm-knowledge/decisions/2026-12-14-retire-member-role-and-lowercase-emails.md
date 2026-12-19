---
type: decision
status: accepted
summary: Membership is not a role; the MEMBER role and users.is_admin were removed (roles are USER | ADMIN), and emails are enforced lowercase by a CHECK constraint.
date: 2026-12-14
prs: [220, 223]
sources:
  - prisma/schema.prisma
  - helpers/isSocio.ts
  - auth.ts
verified: 5b1dd75
updated: 2026-12-19
tags: [users, auth, database]
---

# Retire the MEMBER role, enforce lowercase emails

## Context

`role = MEMBER` duplicated what `user_membership` already says, and went stale every year. Nothing wrote it (better-auth's role field accepts only USER/ADMIN) and nothing read it: membership already came from `isSocio`. `users.is_admin` equalled `role = ADMIN` and was unused. Emails were unique but case-sensitive, and the deleted-account check on sign-in compared the email without lowercasing.

## Decision

- Membership comes only from valid memberships (`isSocio`). `UserRole` is `ADMIN | USER`; `is_admin` is dropped. Expand #220 moved every MEMBER to USER; contract #223 removed the enum value (the cast fails, changing nothing, if a MEMBER row remains).
- `CHECK (email = lower(email))`: with the existing unique index, uniqueness becomes case-insensitive.
- The deleted-account check looks the email up lowercased, as better-auth does.

## Alternatives considered

- **`citext` or an expression index** for case-insensitive emails — unnecessary once better-auth lowercases and a CHECK guarantees it.

## Consequences

- Prisma ignores CHECK constraints, so the constraint lives only in the migration; anything writing emails outside better-auth must lowercase them.
- The "member" filter in the admin users table is a computed column, not a role.

## Related

- System: [[auth-and-onboarding]], [[memberships-and-payments]]
- Builds on [[2026-09-23-membership-read-from-rows-not-role]]
- [[2026-12-11-expand-contract-migrations]]
