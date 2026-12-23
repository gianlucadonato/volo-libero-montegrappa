---
type: decision
status: accepted
summary: Browser translation stays allowed (DOM guards absorb React's removeChild errors), deploymentId is the commit SHA for version-skew protection, and posthog-js is off on the dev server.
date: 2026-12-11
prs: [163]
sources:
  - lib/browser-guards.ts
  - instrumentation-client.ts
  - next.config.ts
verified: 5b1dd75
updated: 2026-12-19
tags: [frontend, observability, deploy]
---

# Survive page translation and stale chunks instead of blocking them

## Context

All production errors in PostHog error tracking over 90 days were browser errors (#163):

- `NotFoundError` from `removeChild`/`insertBefore`, almost all from Chrome with a non-Italian UI language: Google Translate replacing text nodes under React (facebook/react#11538).
- `ChunkLoadError` after deploys: a tab opened before a deploy requests chunks the new image no longer serves.
- About half the issues came from `localhost`, because `pnpm dev` sent events to the only PostHog project.

## Decision

- **Translation stays allowed**: foreign pilots rely on it. `lib/browser-guards.ts` makes the two DOM calls skip a node that has moved instead of throwing (the workaround from the React issue).
- **`deploymentId` is the commit SHA** (`GIT_COMMIT_SHA`), which turns on Next's version-skew protection: on a mismatch the next navigation is a full reload. A lazy chunk that still fails reloads the page once, with a one-minute guard against loops.
- **posthog-js starts only outside development.** Server logs already have their own switch (`OTEL_EXPORTER_ENABLED`).
- Both guards install from `instrumentation-client.ts`, before hydration.

## Alternatives considered

- **Disable translation (`translate="no"`)** — rejected: foreign visitors need it.

## Consequences

- The image build must pass the commit SHA; without it, skew protection is silently off.
- Errors from injected or cross-origin scripts ("Script error.") are not ours and are ignored.

## Related

- System: [[observability]], [[deploy-and-environments]], [[i18n]]
- Gotcha: [[server-action-ids-change-per-build]] (server actions, not covered by `deploymentId`)
