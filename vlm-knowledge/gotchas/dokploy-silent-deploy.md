---
type: gotcha
status: current
summary: A Dokploy deploy that stops at 'Pulling image completed' is a failing service update; look at docker service ps, not the UI.
sources:
  - .github/workflows/build-image.yml
verified: 5b1dd75
updated: 2026-12-19
tags: [infra]
---
# Dokploy deploy hangs silently after the pull

## Symptom

The Dokploy deploy log ends at "Pulling image completed" and nothing else
happens, or the site answers Bad Gateway. Looks like a registry or network
problem; it is not.

## Cause

The `docker service update` after the pull does not converge and retries in a
loop, and Dokploy waits forever without showing why. Seen when switching the
service to the Docker provider: (1) the service spec still referenced the old
locally-built image name; (2) a mount path had a **leading space**, which
Swarm rejects as not absolute (two spaces after the colon in the error).

## What to do

On the server, start from `docker service ps --no-trunc <service>`: the ERROR
column has the real reason. Inspect mounts with
`docker service inspect <service> --format '{{json .Spec.TaskTemplate.ContainerSpec.Mounts}}'`.

## Related

- [[deploy-and-environments]], [[deploy-and-rollback]]
