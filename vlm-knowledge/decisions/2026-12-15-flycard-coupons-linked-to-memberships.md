---
type: decision
status: accepted
summary: Each Flycard coupon links to the membership it came with (coupon.membership_id) and is handed out only while still valid; otherwise the grant records why (too_late or pending).
date: 2026-12-15
prs: [250, 252]
sources:
  - prisma/schema.prisma
  - lib/membership-grant.ts
  - store/coupons.ts
verified: 5b1dd75
updated: 2026-12-19
tags: [memberships, coupons]
---

# Flycard coupons belong to a membership and are given only while valid

## Context

Coupons belonged only to a user, so the profile could not tell which code came with which year, and some users held extra codes from duplicated webhook runs before claims were deduplicated (#250). The grant took any free code of the year regardless of `valid_until`, so people joining late received already-expired codes (#252). Joining the club stays open all year.

## Decision

- `coupon.membership_id`: nullable, unique, FK to `user_membership`, `ON DELETE RESTRICT`. `userId` stays, because it is what marks a code as taken.
- The migration links each CLUB membership to the earliest coupon its user holds for that year; extra codes stay assigned but unlinked.
- `grantMembership` links the coupon it claims; if the user already holds a still-valid unlinked code for that year, that one is linked instead.
- The pool claim skips codes past `valid_until`; the last valid day counts in full in Italian time. The cut-off comes from each year's loaded coupons (`store/coupons.ts`), not a hard-coded date.
- With no coupon the grant returns a `couponNotice`: `too_late` (joined after the codes expired) or `pending` (none left or none loaded; the club sends one by hand). Email, success page and profile show it; `/membership` drops the coupon from the offer once codes have expired.

## Alternatives considered

Not recorded.

## Consequences

- The Flycard validity window is set by the codes loaded each year; loading codes with the right `valid_until` is part of the yearly setup.
- Members who already received an expired code keep it; the profile shows it as expired.
- Apply the migration before deploying #250's code (additive, so safe ahead of time).

## Related

- System: [[memberships-and-payments]]
- [[2026-12-11-idempotent-membership-fulfilment]], [[2026-12-13-memberships-by-year-and-type]], [[2026-12-14-restrict-user-deletes-on-financial-records]]
