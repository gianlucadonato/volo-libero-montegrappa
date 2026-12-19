---
type: decision
status: accepted
summary: BlockNote is held below 0.57 because its server editor leaks window/document onto globalThis and breaks server code; its Yjs peers are declared as direct dependencies.
date: 2026-11-09
prs: [95]
sources:
  - renovate.json
  - package.json
  - lib/news-render.ts
verified: 5b1dd75
updated: 2026-12-19
tags: [dependencies, news, blocknote]
---

# Hold BlockNote below 0.57

## Context

Two Renovate PRs failed (#95):

- **Lock file maintenance**: `@blocknote/core` imports `y-prosemirror` and
  `y-protocols` but declares them as optional peers. A lockfile regenerated from
  scratch skips optional peers, and `lib/news-render.ts` fails at import.
- **BlockNote 0.57**: `ServerBlockNoteEditor` assigns `window` and `document` to
  `globalThis` on first render and never removes them, without `Element` and
  friends. Code that checks `typeof window` then thinks it is in a browser:
  prismjs, loaded by the email templates through `auth.ts` and `proxy.ts`, throws
  `Element is not defined`. In production, auth, the proxy and emails would break
  on every page after the first news save, until a restart.

## Decision

- `y-prosemirror` and `y-protocols` are direct dependencies.
- Renovate holds `@blocknote/**` below `0.57.0`; the rule's description says why.
  Lift it once upstream stops leaking the globals.

## Alternatives considered

- **Clean the globals after each render** — fragile.
- **Render news in a worker thread** — fragile.

## Consequences

- News rendering stays on 0.55-era BlockNote until upstream is fixed.
- Before lifting the hold, test in a browser: save a news, then load other pages
  (typecheck, tests and build all passed on 0.57).

## Related

- System: [[news]], [[ci-and-dependencies]]
- [[2026-09-30-news-in-the-database-with-blocknote]]
