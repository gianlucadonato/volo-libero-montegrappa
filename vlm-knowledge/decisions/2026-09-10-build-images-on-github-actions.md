---
type: decision
status: accepted
summary: The production image is built on GitHub Actions and pushed to GHCR; the Dokploy server only pulls it, never runs next build.
date: 2026-09-10
prs: []
sources:
  - .github/workflows/build-image.yml
  - Dockerfile
verified: 5b1dd75
updated: 2026-12-19
tags: [deploy, ci, docker]
---

# Build images on GitHub Actions, not on the server

## Context

Dokploy originally built the app on the production host. A `next build` there
pushed the load average to 77 and took the site offline: the host's 4 cores and
7.5 GB are shared with Postgres and the running app, which is not enough for a
Next.js build (commit `e072d7f`, direct to `main`).

## Decision

`.github/workflows/build-image.yml` builds the Docker image on a GitHub-hosted
runner and pushes it to GHCR. Dokploy runs the Docker provider and only pulls the
finished image. Never configure Dokploy to build from Git, for production or any
other environment.

## Alternatives considered

- **Build on the Dokploy host** (the original setup) — rejected after the outage
  above: the build competes with production for CPU and memory.

## Consequences

- Production never pays the cost of a build; a deploy is a pull of a ~350 MB image.
- The build's memory budget is sized for the runner, not the server. The runner
  turned out smaller than first assumed, which later forced
  [[2026-11-09-skip-next-typecheck-in-docker-build]].
- Pushing an image does not deploy by itself: see
  [[2026-10-16-deploy-by-webhook-with-health-check-rollback]].
- The same rule is why the preview environment does not use Dokploy's native
  previews ([[2026-12-11-preview-environment-from-a-branch]]).

## Related

- System: [[deploy-and-environments]], [[ci-and-dependencies]]
- [[2026-09-10-standalone-docker-image]]
