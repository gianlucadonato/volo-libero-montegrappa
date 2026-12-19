---
type: decision
status: accepted
summary: Event covers (and later news images) are re-encoded with sharp and uploaded to the public S3 bucket by an admin API route, instead of stored as base64 in the database.
date: 2026-09-29
prs: [7, 10]
sources:
  - lib/public-images.ts
  - lib/event-covers.ts
  - app/api/events/cover/route.ts
  - app/api/news/images/route.ts
verified: 5b1dd75
updated: 2026-12-19
tags: [events, news, storage, s3]
---

# Event covers in the public bucket

## Context

Event covers were base64 data URLs in `events.image_url` (#7):

- every event query, including the list, carried the whole image through
  Prisma, the RSC payload and the HTML;
- uploads went through a server action whose 1 MB body limit broke covers above
  roughly 750 KB once base64-encoded;
- the planned Telegram announcement needed a public URL for `sendPhoto`.

## Decision

- An admin-only multipart route (`POST /api/events/cover`) accepts JPEG, PNG or
  WebP up to 5 MB, re-encodes with sharp (EXIF rotation, max width, JPEG) and
  uploads under `events/covers/` with immutable cache headers. The form uploads
  as soon as the file is picked and stores the returned URL.
- The schema only accepts URLs under the covers prefix.
- #10 generalised this into `lib/public-images.ts`, shared with news images
  (`POST /api/news/images`, under `news/images/`).

## Alternatives considered

- **Keep base64 in the row** — rejected for the payload and body-limit reasons
  above.

## Consequences

- Event lists are light; covers are cached by browsers and CDNs.
- Existing inline covers needed a one-off migration; the temporary `data:image/`
  exception in the schema has since been removed.
- The public bucket must allow public reads on these prefixes.

## Related

- System: [[events]], [[news]]
- [[2026-09-10-public-assets-on-s3-private-uploads-on-r2]]
- [[2026-09-30-announce-events-and-news-on-telegram]]
