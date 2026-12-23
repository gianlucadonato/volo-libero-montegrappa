---
type: system
status: current
summary: Docker images built on GitHub Actions, pulled by Dokploy; production and a preview environment; prod DB only through an SSH tunnel.
sources:
  - .github/workflows/build-image.yml
  - Dockerfile
  - scripts/prod.ts
  - scripts/tunnel.ts
  - scripts/db-sync.ts
  - scripts/databases.ts
verified: 5b1dd75
updated: 2026-12-19
tags: [infra]
---
# Deploy and environments

## What it does

Gets `main` into production and any other branch into preview, and gives
scripts safe access to the remote databases.

## How it works

- **Build**: `.github/workflows/build-image.yml` builds the image on GitHub
  Actions and pushes it to GHCR (`latest` + `sha-<commit>` for main;
  `preview` + `preview-sha-<commit>` for other branches), then calls the
  Dokploy webhook. Dokploy only **pulls**; it never builds.
- **Production**: one Dokploy server shared with Postgres. The database is
  not exposed; `pnpm prod <script>` opens an SSH tunnel for the run.
- **Preview**: `preview.vololiberomontegrappa.it`, deployed by pushing to the
  `preview` branch; Neon database (empty, never a copy of prod), Stripe test
  mode, `VLM_ENV=preview`, no Telegram. Its image is built separately because
  `NEXT_PUBLIC_APP_URL` is baked in at build time.
- **Migrations are never automatic**: `pnpm prod db:deploy` /
  `pnpm preview db:deploy`.

## Invariants

- Never build on the server, never switch the Dokploy service back to a Git
  provider, never enable Dokploy's native Preview Deployments.
- Production is never a `db:sync` target and never copied to preview.

## Operations

- [[deploy-and-rollback]]
- [[run-scripts-against-production]]
- [[deploy-to-preview]]

## Gotchas

- [[dokploy-silent-deploy]]
- [[elmeteo-cache-volume-permissions]]
- [[dokploy-schedule-defaults-to-utc]]
- [[neon-pooler-breaks-migrations]]
- [[server-action-ids-change-per-build]]

## Decisions

Newest first; add each new decision here.

- [[2026-12-11-weekly-ghcr-image-cleanup]]
- [[2026-12-11-turbopack-builds-without-layer-cache]]
- [[2026-12-11-preview-environment-from-a-branch]]
- [[2026-12-11-named-database-targets-for-db-sync]]
- [[2026-12-11-expand-contract-migrations]]
- [[2026-12-11-client-resilience-translation-and-version-skew]]
- [[2026-11-09-upload-source-maps-to-posthog]]
- [[2026-11-09-skip-next-typecheck-in-docker-build]]
- [[2026-11-08-production-database-through-ssh-tunnel]]
- [[2026-10-16-deploy-by-webhook-with-health-check-rollback]]
- [[2026-09-24-elmeteo-forecast-scrape-on-a-schedule]]
- [[2026-09-10-standalone-docker-image]]
- [[2026-09-10-public-assets-on-s3-private-uploads-on-r2]]
- [[2026-09-10-build-images-on-github-actions]]
