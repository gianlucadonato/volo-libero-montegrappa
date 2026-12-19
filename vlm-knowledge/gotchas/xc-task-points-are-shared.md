---
type: gotcha
status: current
summary: xc_task rows are shared by every edition: editing points rewrites past leaderboards.
sources:
  - store/xc.ts
  - scripts/newXcEdition.ts
verified: 5b1dd75
updated: 2026-12-19
tags: [xc]
---
# XC task points are shared between editions

## Symptom

Last season's leaderboards change after a task is edited for the new season.

## Cause

`scripts/newXcEdition.ts` links the new edition to the **same** `xc_task`
rows as the previous one; only `xc_edition_tasks` is per edition.

## What to do

To change a task's points or route for a new season, create a new task and
swap it in `xc_edition_tasks` for the new edition. To remove a task, delete
only the new edition's `xc_edition_tasks` row; keep the task, since past
submissions point to it.

## Related

- [[xc-montegrappa]], [[new-xc-season]]
