---
type: decision
status: superseded
summary: The admin dashboard grouped memberships and payments into a club season starting 15 December, derived from payment history.
superseded_by: "[[2026-12-11-membership-year-on-sale-env-var]]"
date: 2026-09-23
prs: []
sources:
  - lib/membership-sale.ts
  - lib/membership-year.ts
verified: 5b1dd75
updated: 2026-12-19
tags: [memberships, admin, dashboard]
---

# Membership season starts on 15 December

## Context

The admin dashboard mixed every year into one view: count cards ignored the
year, and payment charts were pinned to a hard-coded date with no upper bound,
so no past season could be inspected and the code would not survive into the
next year (commit `b212e68`, direct to `main`).

## Decision

At the time: the club year is a season, not a calendar year, because
memberships for year Y go on sale in mid-December of Y-1. A `lib/season.ts`
named the boundary once as **15 December**, chosen against the payment history
(the only cutoff under which no payment contradicted its campaign slug). The
dashboard got a season selector; counts came from membership rows de-duplicated
by user, not from the `MEMBER` role.

## Alternatives considered

- **Calendar year / a hard-coded start date** — the previous behaviour; it mixed
  seasons and could not show past ones.

## Consequences

- Superseded: the year on sale became a hand-set env var
  (`MEMBERSHIP_YEAR_ON_SALE`, `lib/membership-sale.ts`) and statistics group by
  the year each payment is for (`payment.year`), with no date cutoff (#174).
  `lib/season.ts` no longer exists.
- What survived: counts come from membership rows, one per user, not from roles.

## Related

- System: [[memberships-and-payments]]
- [[2026-09-23-membership-read-from-rows-not-role]]
- Replaced by [[2026-12-11-membership-year-on-sale-env-var]]
