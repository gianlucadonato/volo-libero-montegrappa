---
type: decision
status: accepted
summary: /events gets a FullCalendar v7 calendar (vendored via its shadcn registry, month/year/agenda only) plus per-event .ics, add-to-calendar links and a subscribable feed, all built from one helper.
date: 2026-12-14
prs: [240]
sources:
  - lib/event-calendar.ts
  - lib/events-view.ts
  - components/events/EventsCalendarView.tsx
  - components/event-calendar.tsx
  - components/ui/event-calendar-views.tsx
  - app/api/events/calendar.ics
  - app/api/events/[id]/ics
  - fonts
verified: 5b1dd75
updated: 2026-12-19
tags: [events, calendar]
---

# Events calendar with FullCalendar and an ICS feed

## Context

Events were only a card list; #239 asked for a calendar view and a way to add events to personal calendars. The event data has quirks: dates are days, times are optional free text in Italian local time, and `optionalDate` can mean a second day or a backup day with nothing saying which.

## Decision

- **Calendar view** on `/events` behind a list/calendar switch (list stays default): FullCalendar v7 installed through its shadcn registry. The vendored files are ours; they load client-only. Views: month, year, agenda. No week/day views. State in the URL (`?view=calendar&mode=…&date=yyyy-mm`).
- **One helper**, `lib/event-calendar.ts`, builds calendar entries, `.ics` output and Google/Outlook links, so they always agree. Times are used only when they parse as `HH:mm`, otherwise all-day; no end time means two hours.
- `optionalDate` is **never merged** into a multi-day entry: shown as a separate dashed entry, mentioned in exports' descriptions.
- **Public ICS routes**: one event, and a subscribable feed with `REFRESH-INTERVAL` 6h, public caching and an ETag from the body hash (304 when unchanged). UIDs are fixed per event, so re-imports update instead of duplicating.
- In the same PR, site fonts are self-hosted with `next/font/local` (`fonts/`) because `next dev` silently fell back to system fonts when Google Fonts was slow.

## Alternatives considered

- **Render `optionalDate` as a multi-day bar** — wrong whenever it is a backup day.

Other calendar libraries: not recorded.

## Consequences

- Vendored FullCalendar files are edited like our own code; updates come by re-pulling from the registry, not npm alone.
- Changing UID format would duplicate every event in subscribers' calendars.
- Agenda order is reversed with CSS (FullCalendar has no option), keeping screen-reader order oldest first.

## Related

- System: [[events]]
