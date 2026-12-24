---
type: decision
status: accepted
summary: Each membership card's QR carries its year (/verify/<id>?year=YYYY) and the verify page reports on that card (active, expired or inactive); QR codes without a year keep reporting the current card.
date: 2026-12-23
prs: [355]
sources:
  - actions/getMembershipVerification.ts
  - app/(public)/verify/[id]
  - components/profile/ProfileCards.tsx
  - components/membership/MembershipCardDialog.tsx
verified: b50d9fe
updated: 2026-12-23
tags: [membership]
---

# Membership QR verified per card year

## Context

The membership card's QR pointed to `/verify/<id>`, which showed the member's
**current** status. After a renewal, scanning last year's card (a screenshot,
a printed copy) read "active", so an old card proved nothing about itself.

## Decision

- Every card's QR is `/verify/<id>?year=<card year>`.
  `getMembershipVerification` reports on that card: `active` (held and valid
  today), `expired` (held, over) or `inactive` (never held). Flycard rows from
  2025 are not club cards and are ignored.
- QR codes from before this change have no year: they report on the newest
  membership valid today. An invalid `year` is ignored the same way.
- The verify page stays public and minimal: name, member number, years held,
  the state of that one card.

## Alternatives considered

- **Keep reporting the current status** — what made renewed members' old
  cards look valid.

## Consequences

- Expired cards get a QR too, so they can be shown and read as expired.
- The card is meant for a phone screen or a downloaded image; the print
  button and its site-wide print CSS were removed in the same change.

## Related

- System: [[memberships-and-payments]]
- [[current-member]], [[membership-year]]
