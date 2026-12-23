---
type: gotcha
status: current
summary: Server action ids depend on a build-time key; without a fixed NEXT_SERVER_ACTIONS_ENCRYPTION_KEY every deploy breaks saving in tabs already open.
sources:
  - hooks/use-action-error.ts
  - Dockerfile
  - .github/workflows/build-image.yml
verified: 13c2094
updated: 2026-12-23
tags: [deploy, frontend]
---
# Server action ids change with every build

## Symptom

A form shows its generic save error right after a deploy, and works again after
a reload. The container's stdout has `Failed to find Server Action "<id>"`.
PostHog Logs do not show it: Next prints it itself, not through pino.

## Cause

Next puts its server actions encryption key into every action id. Each Docker
build starts clean, so it made a new key and new ids, and a page opened before
the deploy called ids that no longer existed. `deploymentId` does not help: it
reloads on the next navigation, not on an action call.

## What to do

- Keep the GitHub secret `NEXT_SERVER_ACTIONS_ENCRYPTION_KEY` set. The image
  build reads it as a BuildKit secret. If it is missing nothing fails: Next
  silently goes back to a new key per build.
- With the same key, ids survive edits to an action's body (checked with real
  builds in #341). Renaming, moving or removing an action still changes its id.
- Changing the key breaks the pages open at the next deploy, once.
- In client components, handle a failed action call with `useActionError`
  (`hooks/use-action-error.ts`): it asks for a reload when the action is gone
  and sends every other error to PostHog. It never reloads by itself, which
  would drop what the user typed.

## Related

- [[deploy-and-environments]], [[observability]], [[2026-12-11-client-resilience-translation-and-version-skew]]
