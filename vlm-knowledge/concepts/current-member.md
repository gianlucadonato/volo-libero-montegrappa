---
type: concept
status: current
summary: A 'socio': someone holding a membership valid today. Not a role; admins are not members by role.
sources:
  - helpers/isSocio.ts
  - lib/membership-year.ts
verified: 5b1dd75
updated: 2026-12-19
tags: [membership]
---
# Current member (socio)

## Meaning

"Socio" in the UI. A user is a current member when they hold a membership
valid today. Last year's members stay members until their card expires on
31 December; whoever renews early counts at once.

## In the code

- `helpers/isSocio.ts` → `isMembershipValid` / `validMembershipWhere` in
  `lib/membership-year.ts`.
- There is no `MEMBER` role any more (it was a current-state flag that matched
  no single year). Roles are `USER | ADMIN`, and an admin is not a member by role.
- Gates: `/soci`, members-only events, the live map's members filter. The
  card QR is the exception: it reports on the card's own year, not on whether
  the person is a member today
  ([[2026-12-23-membership-qr-verified-per-card-year]]).

## Related

- [[membership-year]], [[memberships-and-payments]]
- [[2026-12-24-live-map-shows-callsigns-not-names]]
