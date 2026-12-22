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
  - lib/event-format.ts
  - components/EventCard.tsx
  - components/EventDetails.tsx
  - components/forms/event-form.tsx
  - app/api/places
verified: 06ffe29
updated: 2026-12-22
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

- Pages: the list features the next event and groups past events by year;
  the event page shows the cover **whole** (`object-contain`, posters carry
  text) over a blurred copy of itself, and opens it full size on click.
  Create/edit (`components/forms/event-form.tsx`) are admin-only and return
  404 to others; unknown event ids return 404.
- Pure, client-safe formatting (dates in UTC, "is past" in Europe/Rome, price,
  Maps links) lives in `lib/event-format.ts`.
- Location: one field with Photon place suggestions; `locationUrl` is derived
  from the picked place, never pasted
  ([[2026-12-22-event-location-from-place-search]]).

## Invariants

- Dates are UTC midnight of the day; `startTime`/`endTime` are Italian local
  time, used only when they parse as `HH:mm` (otherwise all-day).
- `optionalDate` may be a second day *or* a backup day: never merge it into a
  multi-day entry; the calendar shows it dashed, exports mention it.
- `description` and `information` are HTML from the Lexical editor. An
  emptied editor leaves `<p><br></p>`, so "is it empty" is checked on the
  text (`htmlToText`), both in `EventSchema` and before showing the
  information box.
- An event is past when its last day (`eventDate` or `optionalDate`) is before
  today in Europe/Rome; past events lose the sign-up and calendar buttons.

## Related

- [[news]] (shared cover upload and Telegram), [[auth-and-onboarding]].

## Gotchas

- [[dates-at-utc-midnight]]
- [[lexical-editor-hydration-mismatch]]

## Decisions

Newest first; add each new decision here.

- [[2026-12-22-event-location-from-place-search]]
- [[2026-12-14-events-calendar-and-ics-feed]]
- [[2026-11-09-require-email-verification-and-complete-profile]]
- [[2026-09-30-announce-events-and-news-on-telegram]]
- [[2026-09-29-event-covers-in-the-public-bucket]]
