---
type: decision
status: accepted
summary: News moved from Keystatic files to a News table written in-app by admins with BlockNote; block JSON is the source of truth and sanitised HTML is rendered on save.
date: 2026-09-30
prs: [3, 10, 11]
sources:
  - actions/news/upsertNews.ts
  - components/news/NewsEditor.tsx
  - lib/news-render.ts
  - lib/news-schema.ts
  - store/news.ts
  - next.config.ts
verified: 5b1dd75
updated: 2026-12-19
tags: [news, cms, blocknote]
---

# News in the database with BlockNote

## Context

News started as Keystatic `.mdoc` files (#3), edited through Keystatic Cloud.
That meant a second login for admins, and the planned Telegram announcement
needed a hook on publish (#10).

## Decision

- A `News` table (Italian only) with soft deletes, drafts and future-dated
  publishing. Admins write at `/news/new` and `/news/<slug>/edit` with BlockNote.
- The block JSON in `content` is the source of truth; `contentHtml` is rendered
  and **sanitised** with an allowlist on save (`lib/news-render.ts`) and served
  as-is. Editor and renderer share one schema (`lib/news-schema.ts`).
- Slugs are fixed at creation and kept by deleted news, so shared links never
  break.
- `@blocknote/server-util` is in `serverExternalPackages`; Next cannot bundle it.
- Keystatic, its routes and the old content files were removed (#10, #11).

## Alternatives considered

- **Keystatic (git-backed CMS)** — the previous solution; rejected for the
  separate login and the lack of a publish hook inside the app.

## Consequences

- Publishing is a database write, so it can trigger side effects such as
  [[2026-09-30-announce-events-and-news-on-telegram]].
- News content is not in git; it lives in production data.
- BlockNote upgrades are risky on the server side: see
  [[2026-11-09-hold-blocknote-below-0-57]].

## Related

- System: [[news]], [[data-layer]]
- [[2026-09-29-event-covers-in-the-public-bucket]]
