---
type: decision
status: superseded
summary: Renovate opens minor/patch PRs as soon as they clear a 3-day release age (strict), schedules majors weekly, and automerged only non-major dev dependencies; Prisma and Tailwind are never automerged.
superseded_by: "[[2026-12-14-renovate-automerge-non-major]]"
date: 2026-11-09
prs: [50, 105]
sources:
  - renovate.json
verified: 5b1dd75
updated: 2026-12-19
tags: [dependencies, renovate, ci]
---

# Renovate update policy

## Context

The first Renovate run found about 65 updates, all held behind a Monday-morning
schedule with low concurrency limits; clearing the backlog would have taken
weeks (#50). Then Renovate PRs failed `pnpm install` because they bumped to
versions under 24 hours old, which pnpm rejects: `minimumReleaseAge` only gated
merging, and the PRs were opened immediately (#105).

## Decision

At the time:

- The weekly schedule applies only to major updates; minor and patch PRs open as
  soon as they clear `minimumReleaseAge` (3 days). Concurrency 10, no hourly limit.
- `internalChecksFilter: "strict"` (#105): a PR is opened only once the version
  is old enough, well past pnpm's 24-hour window.
- Automerge only for the non-major dev-dependency group, after CI passes.
- **Prisma** is never automerged (the generated client under `prisma/generated`
  must be regenerated and committed by hand), nor **Tailwind CSS** (CI cannot
  catch visual regressions).

## Alternatives considered

- **`config:recommended` defaults** — too slow for the backlog (#50).

## Consequences

- Superseded in part: commit `74b4a25` (2026-12-14) turned automerge on for every
  non-major update, not only dev dependencies. The schedule, the strict release
  age and the Prisma/Tailwind opt-outs still hold.
- Package-specific holds live in `renovate.json` with their reason, for example
  [[2026-11-09-hold-blocknote-below-0-57]].

## Related

- System: [[ci-and-dependencies]]
- [[2026-10-30-ci-checks-on-pull-requests]]
- Replaced by [[2026-12-14-renovate-automerge-non-major]]
