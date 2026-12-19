---
type: decision
status: accepted
summary: The year on sale comes from the MEMBERSHIP_YEAR_ON_SALE env var; membership validity depends only on the membership's own dates, and stats group by payment.year instead of a 15 December cutoff.
date: 2026-12-11
prs: [174, 178, 179]
sources:
  - lib/membership-sale.ts
  - lib/membership-year.ts
  - helpers/isSocio.ts
  - env.ts
  - prisma/schema.prisma
verified: 5b1dd75
updated: 2026-12-19
tags: [memberships, configuration]
---

# Year on sale from MEMBERSHIP_YEAR_ON_SALE, validity from the membership itself

## Context

A `NEXT_YEAR` constant, bumped by hand on 15 December, answered two questions at once: which year is on sale, and who is a member (#174). Bumping it dropped every member who had not yet renewed, two weeks before their card expired, and it needed a code change and a deploy. Admin stats split seasons by a 15 December date. The QR verification also showed members as inactive all day on 31 December, because `validUntil` is stored at midnight.

## Decision

- **Year on sale**: the required env var `MEMBERSHIP_YEAR_ON_SALE`, read server-side by `membershipYearOnSale()`. Client components get the year as a prop. Opening registrations = change the env var and redeploy (no rebuild).
- **Validity**: a membership counts from payment until the end of its `validUntil` day (31 December of its year if empty), via `isMembershipValid()` and its Prisma twin `validMembershipWhere()`. December renewals count at once; last year's cards count until 31 December.
- **Stats** group by a new `payment.year` column, set by `grantMembership`. `lib/season.ts` is gone.
- The copy says registrations are open "for {year}" instead of naming a fixed opening date (#179).

## Alternatives considered

- **Keep a date cutoff (15 December) in code** — conflated sale and validity, and needed a deploy every year.

## Consequences

- The app does not start without `MEMBERSHIP_YEAR_ON_SALE`.
- Forgetting to move the env var cannot keep an expired card valid; it only keeps the old year on sale (see [[2026-12-11-membership-sales-open-switch]]).
- `payment.year` was added nullable, then made NOT NULL after the code was live (#178) — an instance of [[2026-12-11-expand-contract-migrations]].

## Related

- System: [[memberships-and-payments]]
- Supersedes [[2026-09-23-membership-season-starts-15-december]]
- [[2026-12-11-idempotent-membership-fulfilment]], [[2026-12-11-one-stripe-price-by-lookup-key]]
