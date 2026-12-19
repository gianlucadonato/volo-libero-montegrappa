---
type: decision
status: accepted
summary: Production images build with Turbopack, without the GitHub Actions layer cache, and with server minification off so logged error names stay readable.
date: 2026-12-11
prs: [159, 160]
sources:
  - Dockerfile
  - next.config.ts
  - .github/workflows/build-image.yml
  - .github/workflows/ci.yml
verified: 5b1dd75
updated: 2026-12-19
tags: [build, ci, deploy]
---

# Turbopack image builds, no layer cache, unminified server bundle

## Context

Production image builds took 14–27 minutes (#159). Measured on one run: about 4.6 minutes of `next build --webpack`, and 3–8 minutes exporting the buildx layer cache to GitHub Actions, which then had zero cache hits. A "free disk space" step existed only because that export filled the runner's disk. Webpack had been kept because Turbopack's standalone output could not resolve `pino`/`pg` at runtime (vercel/next.js#91654), fixed in Next 16.4.

After switching, Turbopack minified the server bundle, so logged errors came out as `"type": "n"` with mangled stacks (#160).

## Decision

- Build with Turbopack in both the Dockerfile and the CI build job (kept in sync).
- No `cache-from`/`cache-to: type=gha`, and no disk-cleanup step.
- `experimental.serverMinification: false` in `next.config.ts`; the browser bundle is still minified.
- `lib/elmeteo-images.ts` marks its runtime `readdir` with `/*turbopackIgnore: true*/`, otherwise Turbopack traces the whole project into the standalone output.

## Alternatives considered

- **Keep the GHA layer cache** — every commit changes the sources, so `next build` always reruns; the export cost minutes and saved under one.
- **Keep webpack** — only needed for the old standalone resolution bug, now fixed.
- **Keep server minification** — readable error class names and stacks in PostHog logs matter more than image size; the cold-start penalty Next warns about applies to serverless, not to a long-running container.

## Consequences

- The standalone `.next` is roughly twice as big without server minification (about 70 MB more image).
- Any new dynamic filesystem access at runtime may need a `turbopackIgnore` hint to keep the standalone output small.
- If builds slow down again, measure per step before reintroducing a cache.

## Related

- System: [[deploy-and-environments]], [[observability]], [[ci-and-dependencies]]
- [[2026-12-11-logs-in-posthog-replace-metrics]]
