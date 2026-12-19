---
type: system
status: current
summary: The club's cross-country certificate: yearly editions, tasks from .tsk files, enrollments, IGC uploads validated into leaderboards.
sources:
  - app/api/xc
  - actions/xc
  - components/xc
  - store/xc.ts
  - schemas/xc.ts
  - lib/igc-parser.ts
  - lib/tsk-parser.ts
  - lib/track-validator.ts
  - lib/xc-task.ts
  - lib/xc-season.ts
  - scripts/newXcEdition.ts
verified: 5b1dd75
updated: 2026-12-19
tags: [xc]
---
# XC Montegrappa

## What it does

The largest feature. Each season pilots enroll in an **edition**, fly
predefined **tasks** (in BASIC / INTERMEDIATE / ADVANCED categories), upload
their IGC tracks, and the validated flights build per-category leaderboards
and progress towards a certificate handed out in October. See [[xc-season]]
and [[xc-edition-and-tasks]].

## How it works

- Tasks are route files (`.tsk` / `.xctsk`) parsed by `lib/tsk-parser.ts`;
  tracks are IGC files parsed by `lib/igc-parser.ts` and checked against the
  task's turnpoints by `lib/track-validator.ts`.
- Uploads go to the XC S3 bucket via presigned URLs (`lib/s3.ts`).
- Task pages are reached by QR codes on the ground; `lib/xc-task.ts` maps
  task ↔ URL, re-basing between **per-category** and **global** numbering.
- The current season is computed (`xcSeasonYear()` in `lib/xc-season.ts`);
  the edition row is not, and must be created each year.

## Invariants

- `xc_task` rows are shared between editions: editing `points` rewrites past
  leaderboards. Create a new task instead ([[xc-task-points-are-shared]]).
- Removing a task from a season means deleting its `xc_edition_tasks` row for
  that edition only; past submissions point at the task.

## Operations

- [[new-xc-season]]

## Decisions

Newest first; add each new decision here.

- [[2026-11-09-require-email-verification-and-complete-profile]]
- [[2026-10-30-xc-season-october-to-september]]
- [[2026-09-10-public-assets-on-s3-private-uploads-on-r2]]
