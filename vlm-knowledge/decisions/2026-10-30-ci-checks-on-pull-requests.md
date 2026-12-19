---
type: decision
status: accepted
summary: Because merging to main deploys to production, every PR runs lint, typecheck, tests and a production next build in CI before it can merge.
date: 2026-10-30
prs: [93, 106]
sources:
  - .github/workflows/ci.yml
  - .nvmrc
verified: 5b1dd75
updated: 2026-12-19
tags: [ci, quality]
---

# CI checks on pull requests

## Context

Merging to `main` deploys to production, and Renovate was about to start opening
PRs (commit `bbe438b`). Later, the Node 26 and OpenTelemetry 3 updates passed
lint, typecheck and tests but broke the production build, which only ran after
merge, so the breakage reached `main` (#93).

## Decision

- `ci.yml` runs on every PR: a `check` job (lint, typecheck, tests) and a
  `build` job running the same production `next build` as the `Dockerfile` (#93).
- The Node version comes from `.nvmrc` (#106). The `Dockerfile` pins its own
  exact Node version, bumped separately (Renovate tracks it).
- Husky hooks still run locally (pre-commit Biome, pre-push typecheck + tests).

## Alternatives considered

- **`docker build` on every PR** — catches Docker-only failures too, but is much
  slower; rejected in #93.

## Consequences

- Dependency automerge is safe only because of these checks
  ([[2026-11-09-renovate-update-policy]]).
- Since CI type-checks every PR, the Docker build can skip Next's own type check
  ([[2026-11-09-skip-next-typecheck-in-docker-build]]).

## Related

- System: [[ci-and-dependencies]]
- [[2026-09-10-standalone-docker-image]]
