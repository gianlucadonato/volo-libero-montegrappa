---
type: decision
status: accepted
summary: The local Postgres container stays on the production major (18), with a Renovate allowedVersions hold lifted only together with the production upgrade.
date: 2026-12-14
prs: [214]
sources:
  - docker/docker-compose.postgres.yml
  - renovate.json
verified: 5b1dd75
updated: 2026-12-19
tags: [database, dependencies]
---

# Local Postgres pinned to the production major

## Context

Renovate bumped the local Postgres image to 19 while production runs 18. A local server newer than the client tools made `pnpm db:sync` fail with `aborting because of server version mismatch`, and a different major hides version-specific behaviour (#214).

## Decision

- Local image `postgres:18-alpine`.
- A Renovate rule holds the `postgres` image below 19 (`allowedVersions: "<19"`).

## Alternatives considered

Not recorded.

## Consequences

- Upgrade production and local together, lifting the Renovate hold in the same change.
- After a major switch locally: recreate the container and re-run `pnpm db:sync`.

## Related

- System: [[data-layer]], [[ci-and-dependencies]]
- [[2026-12-11-named-database-targets-for-db-sync]]
