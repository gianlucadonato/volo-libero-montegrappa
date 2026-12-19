---
type: system
status: current
summary: Club events with covers, sign-up, a FullCalendar calendar view, add-to-calendar links and a subscribable iCalendar feed.
sources:
  - lib/event-calendar.ts
  - lib/events-view.ts
  - components/events
  - app/api/events
  - lib/event-covers.ts
verified: 5b1dd75
updated: 2026-12-19
tags: [events]
---
# Events

## What it does

Event list and calendar on `/events`, event sign-up (onboarding-gated, some
events members-only), Telegram announcements of new events, `.ics` export.

## How it works

- Default view is the card list; `?view=calendar&mode=month|year|agenda&date=yyyy-mm`
  switches to the calendar (`lib/events-view.ts`). FullCalendar v7 is
  installed through its shadcn registry: `components/event-calendar*.tsx` and
  `components/ui/event-calendar-views.tsx` are vendored copies we own.
- `lib/event-calendar.ts` is the single source for calendar entries, `.ics`
  and Google/Outlook links, so they all agree.
- Feeds: `GET /api/events/{id}/ics`, `GET /api/events/calendar.ics` (ETag
  from the body). UIDs are stable (`event-<id>@…`) so re-imports update.

## Invariants

- Dates are UTC midnight of the day; `startTime`/`endTime` are Italian local
  time, used only when they parse as `HH:mm` (otherwise all-day).
- `optionalDate` may be a second day *or* a backup day: never merge it into a
  multi-day entry; the calendar shows it dashed, exports mention it.

## Related

- [[news]] (shared cover upload and Telegram), [[auth-and-onboarding]].

## Gotchas

- [[dates-at-utc-midnight]]

## Decisions

Newest first; add each new decision here.

- [[2026-12-14-events-calendar-and-ics-feed]]
- [[2026-11-09-require-email-verification-and-complete-profile]]
- [[2026-09-30-announce-events-and-news-on-telegram]]
- [[2026-09-29-event-covers-in-the-public-bucket]]
