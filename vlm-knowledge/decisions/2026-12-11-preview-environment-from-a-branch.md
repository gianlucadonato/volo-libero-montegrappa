---
type: decision
status: accepted
summary: A persistent preview environment is deployed by pushing to the preview branch, from an image built on GitHub Actions, with its own empty database and Stripe test mode; Dokploy's native previews are never used.
date: 2026-12-11
prs: [143]
sources:
  - .github/workflows/build-image.yml
  - scripts/prod.ts
  - lib/logger.ts
verified: 5b1dd75
updated: 2026-12-19
tags: [deploy, preview, environments]
---

# Preview environment from a branch

## Context

The membership subscription flow needed testing against Stripe test mode
without touching production (#143).

## Decision

- `build-image.yml`: `main` builds production (`latest` + `sha-<commit>`). A push
  to `preview`, or a manual run on any other branch, builds an image with the
  preview URL baked into `NEXT_PUBLIC_APP_URL`, tags it `preview` +
  `preview-sha-<commit>`, and calls the preview deploy webhook.
- The `preview-sha-` prefix keeps a preview build from overwriting a production
  rollback tag. Production and preview have separate concurrency groups. Source
  maps are uploaded only for production.
- The preview app has its own empty database (never copy production data there),
  Stripe test mode and `VLM_ENV=preview`; Telegram, ElMeteo scraping and object
  storage are deliberately unset.
- `pnpm preview <script>` is `scripts/prod.ts` targeting the preview database.

## Alternatives considered

- **Dokploy's native Preview Deployments** — rejected: they need a Git source and
  run `next build` on the Dokploy host, the build that once took production down
  ([[2026-09-10-build-images-on-github-actions]]).

## Consequences

- `NEXT_PUBLIC_*` values are baked at build time, so preview needs its own image.
- Any deployed environment must log JSON: a "not production" check in the logger
  crashed the preview container.
- The preview database was later moved to Neon; it stays empty of production data.

## Related

- System: [[deploy-and-environments]], [[memberships-and-payments]]
- [[2026-10-16-deploy-by-webhook-with-health-check-rollback]]
- [[2026-11-08-production-database-through-ssh-tunnel]]
