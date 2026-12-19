---
type: decision
status: accepted
summary: Production builds upload source maps to PostHog error tracking and delete them from the build, so stack traces are readable but maps are never served; failures never block a deploy.
date: 2026-11-09
prs: [22]
sources:
  - next.config.ts
  - Dockerfile
  - .github/workflows/build-image.yml
verified: 5b1dd75
updated: 2026-12-19
tags: [observability, posthog, build]
---

# Upload source maps to PostHog

## Context

PostHog error tracking showed only minified frames: almost every issue was a
generic error at line 1 of a bundled chunk (#22).

## Decision

- `next.config.ts` wraps the config with `withPostHogConfig` **only when
  `POSTHOG_PERSONAL_API_KEY` is set**. The build injects chunk ids, uploads the
  maps and **deletes them afterwards**, so they are never served.
- `failOnError: false`: a bad key or a PostHog outage is logged and the build
  continues.
- In the `Dockerfile` the key is a BuildKit secret mounted only into the build
  step, never written to an image layer. The commit SHA comes in as a build arg
  to tag the release, since `.git` is not in the build context.
- Only production builds upload maps (#143).

## Alternatives considered

Not recorded.

## Consequences

- Local builds and builds without the key are unchanged.
- Symbol upload can fail silently; check PostHog's symbol sets if traces turn
  minified again.

## Related

- System: [[observability]], [[deploy-and-environments]]
- [[2026-09-11-logs-and-traces-to-posthog-over-otlp]]
