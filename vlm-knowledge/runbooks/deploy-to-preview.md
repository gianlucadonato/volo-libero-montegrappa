---
type: runbook
status: current
summary: Push a branch to `preview` to deploy it on the preview environment; migrate with pnpm preview db:deploy.
sources:
  - .github/workflows/build-image.yml
verified: 5b1dd75
updated: 2026-12-19
tags: [infra]
---
# Deploy a branch to preview

**When:** testing a branch end to end (Stripe test mode, real build). Full
detail: README, "Preview environment".

## Steps

1. `git push --force origin my-branch:preview` (or run "Build and push image"
   by hand from any non-main branch).
2. If the branch has a migration: `pnpm preview db:deploy`.
3. Stripe test card `4242 4242 4242 4242`, any future date and CVC.

## Rules

- The preview database is empty and stays that way: never copy production
  member data there (third-party host).
- Never enable Dokploy's native Preview Deployments: they build on the server.

## If it goes wrong

- [[neon-pooler-breaks-migrations]], [[dokploy-silent-deploy]]

## Related

- [[deploy-and-environments]]
