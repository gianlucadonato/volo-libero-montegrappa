---
type: runbook
status: current
summary: Merge to main deploys production; migrations are applied by hand; roll back by pinning the sha tag.
sources:
  - .github/workflows/build-image.yml
verified: 5b1dd75
updated: 2026-12-19
tags: [infra]
---
# Deploy and roll back production

**When:** every merge to `main`. Full detail: README, "Deployment".

## Steps

1. Merge to `main`. GitHub Actions builds the image, pushes `latest` and
   `sha-<commit>` to GHCR and calls the Dokploy webhook; Dokploy pulls and restarts.
2. If the release has a new migration, run `pnpm prod db:deploy` (before or
   right after the deploy, depending on whether it is an expand or a contract
   step: [[expand-contract-migrations]]).

## Verify

The site loads, `/api/health` answers, PostHog logs show the new release.

## If it goes wrong

- Roll back: point the Dokploy service at the last good `sha-<commit>` tag
  instead of `latest`.
- Deploy stuck after the pull: [[dokploy-silent-deploy]].
- Never "fix" it by building on the server; that once took production down.

## Related

- [[deploy-and-environments]]
