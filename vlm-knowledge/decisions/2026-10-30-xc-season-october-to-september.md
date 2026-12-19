---
type: decision
status: accepted
summary: XC Montegrappa seasons run 1 October – 30 September, named after the year they end in, computed by lib/xc-season.ts and independent of the membership year.
date: 2026-10-30
prs: [17]
sources:
  - lib/xc-season.ts
  - store/xc.ts
  - scripts/newXcEdition.ts
  - app/api/xc/tasks/[id]/upload/route.ts
verified: 5b1dd75
updated: 2026-12-19
tags: [xc, season]
---

# XC season runs October to September

## Context

XC Montegrappa seasons run from 1 October to 30 September. The XC code was tied
to the membership year constant, which turned over in mid-December, so opening a
new XC season would also have opened the next membership year, and the page copy
described a calendar year (#17).

## Decision

- `lib/xc-season.ts` (`xcSeasonYear`, `xcSeasonBounds`, `xcSeasonRange`): pure,
  client-safe, UTC. Season 2027 = 1 Oct 2026 – 30 Sep 2027, edition id 2027.
- Every XC path uses it; the membership year is never used for XC.
- The upload flight-date window is computed per request, so the season rolls
  over without a restart. New editions store season bounds.

## Alternatives considered

- **Share the membership year** — the previous behaviour; it coupled two
  calendars with different turnover dates.

## Consequences

- Each year, the next edition must exist **before** 1 October (create it with
  `scripts/newXcEdition.ts` via `pnpm prod`), or the XC section finds no tasks
  and enrollment returns 404. The README holds the yearly checklist.
- Tests that depend on the season pin the clock.

## Related

- System: [[xc-montegrappa]]
- [[2026-11-08-production-database-through-ssh-tunnel]]
