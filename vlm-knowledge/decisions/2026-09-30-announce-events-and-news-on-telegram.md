---
type: decision
status: accepted
summary: New events and published news are posted to topics of the club's Telegram group with grammY's Api client in after(), never throwing, with no bot process; news post at most once.
date: 2026-09-30
prs: [9, 12]
sources:
  - lib/telegram.ts
  - lib/telegram-caption.ts
  - actions/upsertEvent.ts
  - actions/news/upsertNews.ts
verified: 5b1dd75
updated: 2026-12-19
tags: [telegram, events, news]
---

# Announce events and news on Telegram

## Context

The club communicates in a Telegram group with topics. Admins wanted new events
(#9) and news (#12) to appear there without posting them by hand.

## Decision

- Use grammY's `Api` client only (`sendPhoto` with `message_thread_id`): no bot
  process, no webhook.
- Post in `after()`, so saving is not slowed. Announce functions never throw: a
  Telegram failure is logged and the save still succeeds.
- Each kind has its own topic env var; a kind is off unless its config is
  complete, so events and news are enabled independently.
- **Events:** announced only on create, behind a form switch (on by default).
  Edits are never announced.
- **News:** posted only if public at that moment (drafts and future-dated news
  are skipped, not scheduled) and at most once: `news.announced_at` is claimed
  atomically with `updateMany` and released if the post fails.
- Captions convert the rich text to Telegram's HTML subset and fit the
  1024-character caption limit without breaking tags.

## Alternatives considered

Not recorded.

## Consequences

- A future-dated news is never announced automatically; an admin has to post it
  when it goes live (by editing it with the switch on).
- The bot must be a group admin allowed to post. Preview leaves Telegram unset.

## Related

- System: [[events]], [[news]]
- [[2026-09-29-event-covers-in-the-public-bucket]]
- [[2026-09-30-news-in-the-database-with-blocknote]]
