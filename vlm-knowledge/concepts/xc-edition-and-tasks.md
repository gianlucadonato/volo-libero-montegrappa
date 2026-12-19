---
type: concept
status: current
summary: Editions (one per XC season), tasks shared across editions, categories, and per-category vs global task numbering.
sources:
  - store/xc.ts
  - lib/xc-task.ts
  - prisma/schema.prisma
verified: 5b1dd75
updated: 2026-12-19
tags: [xc]
---
# XC edition and tasks

## Meaning

- **Edition** (`xc_editions`): one per [[xc-season]], with `min_points` /
  `max_points` thresholds for the certificate; one edition is active.
- **Task** (`xc_task`): a route to fly, defined by a `.tsk`/`.xctsk` file,
  worth points, in a **category** (BASIC, INTERMEDIATE, ADVANCED).
- **Edition tasks** (`xc_edition_tasks`): which tasks belong to which edition.
  Task rows are shared between editions.
- **Enrollment**: a pilot joining an edition. **Submission**: an uploaded IGC
  track, validated against a task.

## In the code

QR codes on the ground point at task URLs; `lib/xc-task.ts` converts between
the number within a category and the global task number.

## Related

- [[xc-montegrappa]], [[xc-task-points-are-shared]]
