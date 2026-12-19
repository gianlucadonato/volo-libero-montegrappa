---
type: gotcha
status: current
summary: The ElMeteo cache volume must be owned by uid 1001 or caching fails silently.
sources:
  - lib/elmeteo-images.ts
  - Dockerfile
verified: 5b1dd75
updated: 2026-12-19
tags: [meteo, infra]
---
# ElMeteo cache volume permissions

## Symptom

Weather images are never cached, with nothing in the logs.

## Cause

The host bind mount for `ELMETEO_CACHE_DIR` is created owned by root, but the
container runs as the non-root `nextjs` user (uid 1001, see `Dockerfile`).
`lib/elmeteo-images.ts` wraps the directory read in try/catch, so the app
starts normally. Same silent failure if `ELMETEO_CACHE_DIR` is unset: the code
falls back to the OS temp dir and ignores the volume.

## What to do

After (re)creating the volume, `chown -R 1001:1001` the host directory, then
probe from inside the running container (`touch <dir>/.probe`). Select the
container by the swarm service **label**, not `docker ps -f name=`, which
matches substrings and can return the preview container too.

## Related

- [[weather-and-elmeteo]], [[deploy-and-environments]]
