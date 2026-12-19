---
type: decision
status: accepted
summary: The Docker image uses Next's standalone output from a multi-stage Dockerfile instead of railpack, and PR CI runs the same production next build.
date: 2026-09-10
prs: [93]
sources:
  - Dockerfile
  - next.config.ts
  - .github/workflows/ci.yml
verified: 5b1dd75
updated: 2026-12-19
tags: [deploy, docker, build]
---

# Standalone Docker image

## Context

The first container builds used railpack and produced an image of about 945 MB
(commit `61f726e`, direct to `main`).

## Decision

- `next.config.ts` sets `output: "standalone"`; a multi-stage `Dockerfile` copies
  `.next/standalone` plus the paths Next does not trace (see the `Dockerfile`
  comments), giving an image of about 350 MB.
- The PR CI `build` job (#93) runs the same production `next build` with the same
  placeholder env vars as the `Dockerfile`, so a dependency update that breaks
  the production bundle fails on the PR, not after merge.

## Alternatives considered

- **railpack** — about 945 MB against about 352 MB.
- **`docker build` on every PR** (#93) — would also catch Docker-only breakage,
  but is much slower; `next build` catches the common bundler/toolchain failures.

## Consequences

- The CI build env placeholders and the `Dockerfile` ones must be kept in sync.
- Files read from disk at runtime (such as `content/`) must be copied into the
  image explicitly.
- At the time production built with `--webpack`, because Turbopack's standalone
  output was broken on Next 16.2.x (vercel/next.js#91654). That pin was dropped
  in #159 once Next 16.4 fixed it ([[2026-12-11-turbopack-builds-without-layer-cache]]).

## Related

- System: [[deploy-and-environments]], [[ci-and-dependencies]]
- [[2026-09-10-build-images-on-github-actions]]
- [[2026-10-30-ci-checks-on-pull-requests]]
