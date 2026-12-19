---
type: decision
status: accepted
summary: After pushing the image, CI calls Dokploy's deploy webhook; only one image build runs at a time and newer pushes cancel older ones; a failing health check rolls back.
date: 2026-10-16
prs: [16, 94]
sources:
  - .github/workflows/build-image.yml
  - app/api/health/route.ts
verified: 5b1dd75
updated: 2026-12-19
tags: [deploy, ci, dokploy]
---

# Deploy by webhook, one build at a time, health-check rollback

## Context

Dokploy's auto-deploy reacts to git pushes, not to a new image in GHCR, so every
image built on GitHub Actions ([[2026-09-10-build-images-on-github-actions]])
had to be deployed by hand (#16). Later, a burst of merges started five image
builds at once; they finished out of order, so an older build could deploy over
a newer one (#94).

## Decision

- `build-image.yml` calls the Dokploy deploy webhook (a repository secret) once
  the image is pushed; the step is skipped when the secret is unset (#16).
- Dokploy runs a Swarm health check on `/api/health` (probed with `node`, the
  image has no curl), start-first updates and rollback on failure, so a deploy
  that fails its health check leaves the previous container serving.
- `concurrency` with `cancel-in-progress: true` (#94): one image build per
  environment, and a newer push cancels the build in progress. The newest commit
  contains everything the cancelled builds had.

## Alternatives considered

Not recorded.

## Consequences

- Merging to `main` deploys to production with no manual step.
- A cancelled build is expected, not a failure to chase.
- Production and preview have separate concurrency groups
  ([[2026-12-11-preview-environment-from-a-branch]]).

## Related

- System: [[deploy-and-environments]], [[ci-and-dependencies]]
