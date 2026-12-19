---
type: decision
status: accepted
summary: Admins delete users from the users table; a user with any record is soft-deleted (deletedAt, sessions ended) and can be restored, only a user with no records is removed for good.
date: 2026-12-14
prs: [218]
sources:
  - actions/userDeletion.ts
  - actions/getUsers.ts
  - auth.ts
verified: 5b1dd75
updated: 2026-12-19
tags: [admin, users, auth]
---

# Soft delete and restore users

## Context

Admins needed to delete accounts. Foreign keys alone could not decide safely: XC data is `ON DELETE CASCADE`, so a hard delete would silently erase a pilot's flights. The existing deleted-user check only covered email sign-in; the auto sign-in after email verification got through.

## Decision

- The mode is chosen server-side. **No records at all** → hard delete (with accounts and sessions). **Any record** (payments, memberships, coupons, event registrations, XC data, content they created, payments they recorded) → soft delete: `deletedAt` set, sessions ended.
- Relations are counted explicitly in `RECORD_RELATIONS` (`actions/userDeletion.ts`), inside a transaction holding the user row lock (the same lock `grantMembership` takes).
- A `databaseHooks.session.create.before` hook in `auth.ts` refuses a session to a deleted user by any path.
- Soft-deleted users are hidden unless "show deleted" is on; they can be restored. Admins cannot delete themselves.

## Alternatives considered

- **Rely on foreign keys to refuse the delete** — XC relations cascade, so data would be lost silently.

## Consequences

- **A relation added to `User` must be added to `RECORD_RELATIONS`.**
- A soft-deleted user's email stays taken; restore is the way back.

## Related

- System: [[auth-and-onboarding]], [[data-layer]]
- [[2026-12-14-restrict-user-deletes-on-financial-records]]
