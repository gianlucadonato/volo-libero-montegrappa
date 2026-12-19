---
type: gotcha
status: current
summary: Chrome's page translation swaps text nodes and makes React throw NotFoundError; guarded, not blocked, in lib/browser-guards.ts.
sources:
  - lib/browser-guards.ts
  - instrumentation-client.ts
verified: 5b1dd75
updated: 2026-12-19
tags: [frontend]
---
# Browser translation crashes React

## Symptom

`NotFoundError` from `removeChild` / `insertBefore` in PostHog, mostly from
foreign pilots whose browser translates the Italian site; the page goes blank.

## Cause

Google Translate replaces text nodes with its own `<font>` elements; React
later touches a node it no longer owns (facebook/react#11538).

## What to do

Nothing new: `guardDomAgainstTranslation()` patches the two DOM calls to skip
moved nodes. Do **not** "fix" it with `translate="no"`: it would hide the site
from the visitors who need translation. Keep the guard installed from
`instrumentation-client.ts`.

## Related

- [[i18n]], [[observability]], [[2026-12-11-client-resilience-translation-and-version-skew]]
