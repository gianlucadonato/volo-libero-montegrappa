---
type: runbook
status: current
summary: Yearly, on 30 Sep / 1 Oct: create the new XC edition with newXcEdition.ts against production.
sources:
  - scripts/newXcEdition.ts
  - lib/xc-season.ts
verified: 5b1dd75
updated: 2026-12-19
tags: [xc, yearly]
---
# Start a new XC season

**When:** evening of 30 September or morning of 1 October. Full checklist:
README, "XC Montegrappa: new season".

## Steps

1. Tasks: only if they change. New tasks need assets uploaded and rows
   added; never edit points of an existing task ([[xc-task-points-are-shared]]).
2. Rules PDF: if there is a new version, update both links (XC page and
   enroll modal).
3. Set `EDITION_YEAR` in `scripts/newXcEdition.ts`, then
   `pnpm prod tsx scripts/newXcEdition.ts`.

## Timing

- Too early: the leaderboard's default view jumps to the new, empty edition.
- Too late: from 1 October 00:00 UTC the site looks for the new edition and
  the XC section shows no tasks, enrollment returns 404.

## Verify

`/xc` shows the new year, task pages load, a test enrollment works, the
previous edition is still selectable in the leaderboards.

## Related

- [[xc-montegrappa]], [[xc-season]]
