---
type: decision
status: accepted
summary: Static and legal pages are plain Markdoc files under content/pages read from disk, not MDX, Contentlayer or a CMS.
date: 2026-09-10
prs: []
sources:
  - lib/pages.ts
  - content/pages
  - components/content/MarkdocContent.tsx
verified: 5b1dd75
updated: 2026-12-19
tags: [content, markdoc]
---

# Static legal pages as Markdoc files

## Context

`/privacy-policy` and `/terms-conditions` were linked from the footer but had
no route. Their `.mdx` sources came from the previous site, which used
Contentlayer (commit `80b0a39`, direct to `main`).

## Decision

Pages in `content/pages/` are parsed with Markdoc by `lib/pages.ts` and read
straight off disk. They are legal documents edited as files, not CMS entries.
Raw HTML is not allowed in them: Markdoc drops it silently.

## Alternatives considered

- **Contentlayer** — unmaintained and does not support Next 16.
- **MDX** — no page imports or renders a component, so nothing is lost.
- **The Keystatic reader** (used for news at the time) — not appropriate for
  file-edited legal text. Keystatic was later removed entirely
  ([[2026-09-30-news-in-the-database-with-blocknote]]).

## Consequences

- Editing a page is a code change and a deploy.
- `content/` must be copied into the Docker image, since it is read at runtime.
- These pages are Italian user-facing content, the exception to English-only.

## Related

- System: [[news]]
