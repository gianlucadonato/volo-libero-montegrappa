---
type: system
status: current
summary: Admin-written Italian news stored in the database, edited with BlockNote, rendered and sanitised on save, optionally announced on Telegram.
sources:
  - lib/news-render.ts
  - lib/news-schema.ts
  - store/news.ts
  - components/news
  - lib/telegram.ts
  - lib/public-images.ts
  - app/api/news
verified: 5b1dd75
updated: 2026-12-19
tags: [news]
---
# News

## What it does

Admins write news in-app (`/news/new`, `/news/<slug>/edit`); the public reads
them on `/news`. Publishing can post to the Telegram group's news topic.

## How it works

- Editor: BlockNote, client-only (`components/news/NewsEditor.tsx` via
  `next/dynamic`). The block JSON in `content` is the source of truth;
  `contentHtml` is rendered **and sanitised** on save by `lib/news-render.ts`
  and served as-is.
- Editor and server renderer must share the schema in `lib/news-schema.ts`.
- `@blocknote/server-util` must stay in `serverExternalPackages`
  (`next.config.ts`); Next cannot bundle it.
- Slug fixed at creation (`uniqueNewsSlug`), so shared links never break.
- Public = not draft, not deleted, `publishedAt` reached.
- Images go to the public assets bucket under `news/images/` via
  `POST /api/news/images` (`lib/public-images.ts`, shared with event covers).
- Telegram: `announceNews` runs in `after()`; `upsertNews` claims
  `announcedAt` atomically, posts only if public **now** (future-dated news
  are not scheduled), and releases the claim if Telegram fails.

## Related

- [[events]] (shares image upload and Telegram), [[i18n]] (news are Italian only).

## Decisions

Newest first; add each new decision here.

- [[2026-11-09-hold-blocknote-below-0-57]]
- [[2026-09-30-news-in-the-database-with-blocknote]]
- [[2026-09-30-announce-events-and-news-on-telegram]]
- [[2026-09-29-event-covers-in-the-public-bucket]]
- [[2026-09-10-static-legal-pages-as-markdoc-files]]
