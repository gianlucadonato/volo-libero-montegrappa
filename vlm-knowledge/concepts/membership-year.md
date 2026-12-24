---
type: concept
status: current
summary: The year a membership or payment is FOR; the year on sale is an env var, never a date cutoff.
sources:
  - lib/membership-sale.ts
  - lib/membership-year.ts
verified: 5b1dd75
updated: 2026-12-19
tags: [membership]
---
# Membership year

## Meaning

The calendar year (1 Jan – 31 Dec) a club membership covers. Registrations
for next year open on a day the club chooses (usually mid-December), so a
payment made in December can be for next year.

## In the code

- **On sale**: `MEMBERSHIP_YEAR_ON_SALE`, read by `membershipYearOnSale()`.
  Changed by hand in Dokploy when registrations open ([[open-membership-year]]).
- **Grouping**: stats use the stored year, `user_membership.year` and
  `payment.year`, never the payment date.
- **Validity**: who is a member today depends only on each membership's
  validity ([[current-member]]), never on the year on sale.

There used to be a fixed 15 December cutoff; it was dropped because the
opening day changes every year. Do not reintroduce a date-based season.

## Not to be confused with

[[xc-season]], which runs Oct–Sep and turns over automatically.

## Related

- [[2026-12-23-membership-qr-verified-per-card-year]]
- [[memberships-and-payments]], [[membership-data-traps]]
