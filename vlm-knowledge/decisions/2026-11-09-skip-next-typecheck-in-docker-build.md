---
type: decision
status: accepted
summary: The Docker image build sets SKIP_NEXT_TYPECHECK=1 so Next skips its own type check, which OOM-killed the runner; PR CI still type-checks everything.
date: 2026-11-09
prs: [104]
sources:
  - next.config.ts
  - Dockerfile
verified: 5b1dd75
updated: 2026-12-19
tags: [build, docker, ci]
---

# Skip Next's type check in the Docker build

## Context

An image build was OOM-killed right after "Running TypeScript". The repo was
private at the time, so the GitHub runner had 2 cores and about 8 GB, not the
16 GB the `Dockerfile` assumed. Next starts its type-check worker while the
bundler still holds its large heap; a `@types/node` bump pushed it over (#104).

## Decision

`next.config.ts` sets `typescript.ignoreBuildErrors` only when
`SKIP_NEXT_TYPECHECK=1`, and the `Dockerfile` sets it on the build step. Local
builds and the CI `build` job still type-check.

## Alternatives considered

Not recorded.

## Consequences

- No coverage is lost because every PR runs `pnpm typecheck` and a full
  `next build` before merge ([[2026-10-30-ci-checks-on-pull-requests]]). If those
  PR checks are ever weakened, remove this flag.
- Never set the flag outside the image build.

## Related

- System: [[deploy-and-environments]], [[ci-and-dependencies]]
- [[2026-09-10-build-images-on-github-actions]]
