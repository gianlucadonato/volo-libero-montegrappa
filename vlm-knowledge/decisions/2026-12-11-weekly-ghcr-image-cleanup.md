---
type: decision
status: accepted
summary: A weekly workflow prunes GHCR, keeping latest, preview and the 10 newest sha-tagged images as rollback targets, using a manifest-aware cleanup action.
date: 2026-12-11
prs: [177]
sources:
  - .github/workflows/cleanup-images.yml
verified: 5b1dd75
updated: 2026-12-19
tags: [ci, deploy]
---

# Weekly GHCR image cleanup

## Context

Every commit pushed a roughly 350 MB image to GHCR and nothing deleted them (#177).

## Decision

- `.github/workflows/cleanup-images.yml` runs Mondays; manual runs default to dry run.
- Kept: `latest` and `preview` (the tags Dokploy pulls) and the newest `KEEP_TAGGED` (10) `sha-*` / `preview-sha-*` images as rollback targets. Older tagged images and orphaned untagged versions are deleted, and kept images are validated afterwards.
- Uses `dataaxiom/ghcr-cleanup-action`.

## Alternatives considered

- **`actions/delete-package-versions` with "delete untagged"** — buildx pushes an index whose platform image and provenance attestation are untagged child manifests; deleting untagged versions would break the tagged images.

## Consequences

- Rollback reaches back only to the 10 newest images per stream.
- If the job fails with 403, the repo needs the Admin role in the package's Actions access settings.

## Related

- System: [[deploy-and-environments]], [[ci-and-dependencies]]
