---
type: decision
status: accepted
summary: Visitors who never chose a language and whose browser prefers a non-Italian one get a banner offering to switch, based on Accept-Language; the choice is stored in NEXT_LOCALE for a year.
date: 2026-12-15
prs: [247]
sources:
  - lib/locale-banner.ts
  - components/layout/LanguageBanner.tsx
  - i18n/locale.ts
verified: 5b1dd75
updated: 2026-12-19
tags: [i18n]
---

# Language suggestion banner from Accept-Language

## Context

The site defaults to Italian, and the locale lives in a cookie, not the URL. Visitors whose browsers prefer another language saw the Italian default. The `NEXT_LOCALE` cookie expired with the browser session, so a chosen language was forgotten. Restyles had also added strings only in it/en, so German visitors saw raw keys (#247).

## Decision

- A banner under the navbar, written in the suggested language, for visitors who never picked a language and whose browser prefers another: the first supported language in `Accept-Language`, or English when none is supported. Either button stores the choice, so it does not return.
- The `NEXT_LOCALE` cookie lasts a year.
- No automatic redirect; Italian stays the default.
- `de.json` must carry every key `it.json` has.

## Alternatives considered

- **Detect the visitor's country** — needs IP geolocation (no Cloudflare in front), and the country does not say what the person reads.

## Consequences

- New UI strings must land in it, en and de together.

## Related

- System: [[i18n]]
- [[2026-12-11-client-resilience-translation-and-version-skew]]
