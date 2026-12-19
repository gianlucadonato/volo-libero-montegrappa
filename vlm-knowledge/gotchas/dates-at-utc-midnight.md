---
type: gotcha
status: current
summary: Day-only dates are stored at UTC midnight; parsing dd/mm/yyyy with new Date or comparing as timestamps gives wrong days.
sources:
  - lib/italian-date.ts
  - lib/membership-year.ts
verified: 5b1dd75
updated: 2026-12-19
tags: [dates]
---
# Dates stored at UTC midnight

## Symptom

Birth dates shift by a day or swap day and month; membership cards look
expired on 31 December; years like `0085` become 1985.

## Cause

- Day-only values (profile dates, event dates, `validUntil`) are stored as
  UTC midnight of the day. Compared as instants against "now" in Italy, the
  last day is lost.
- `new Date("dd/mm/yyyy")` parses as month/day; `Date.UTC` maps years 0–99 to the 1900s.

## What to do

Compare calendar days, not timestamps (the helpers in `lib/membership-year.ts`
and `lib/flycard-coupon.ts` count the last day in full, Italian time). Parse
and format dd/mm/yyyy only at the edges with the helpers in `lib/italian-date.ts`.

## Related

- [[2026-12-14-date-columns-for-profile-dates]], [[memberships-and-payments]], [[events]]
