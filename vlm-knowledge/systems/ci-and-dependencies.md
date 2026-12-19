---
type: system
status: current
summary: GitHub Actions CI, husky gates, Renovate with release-age delay and automerge of non-major updates.
sources:
  - .github/workflows/ci.yml
  - .github/workflows/cleanup-images.yml
  - renovate.json
  - .husky
  - biome.json
verified: 5b1dd75
updated: 2026-12-19
tags: [ci]
---
# CI and dependencies

## How it works

- Local gates (husky): pre-commit runs Biome on staged files, pre-push runs
  `typecheck` + `test`.
- PR CI (`.github/workflows/ci.yml`): lint, typecheck, test, and a
  production `next build`. The **Docker image** is built only on push
  (`build-image.yml`), so check `docker build` locally when the Dockerfile or
  the Node runtime changes.
- Renovate (`renovate.json`) opens updates only after a 3-day minimum release
  age; every non-major update merges itself through GitHub auto-merge once
  the required CI checks pass. Majors wait for a human. Custom managers keep
  the Dockerfile's Node version and the `gen:api-client` dlx pins current.
- A weekly workflow deletes old GHCR images.

## Related

- [[deploy-and-environments]]

## Decisions

Newest first; add each new decision here.

- [[2026-12-14-renovate-automerge-non-major]]
- [[2026-12-14-openapi-typescript-via-pnpm-dlx]]
- [[2026-12-14-local-postgres-pinned-to-production-major]]
- [[2026-12-11-weekly-ghcr-image-cleanup]]
- [[2026-12-11-turbopack-builds-without-layer-cache]]
- [[2026-11-09-skip-next-typecheck-in-docker-build]]
- [[2026-11-09-renovate-update-policy]] (superseded)
- [[2026-11-09-remove-grafana-loki-prometheus]]
- [[2026-11-09-hold-blocknote-below-0-57]]
- [[2026-10-30-ci-checks-on-pull-requests]]
- [[2026-10-16-deploy-by-webhook-with-health-check-rollback]]
- [[2026-09-10-standalone-docker-image]]
- [[2026-09-10-build-images-on-github-actions]]
