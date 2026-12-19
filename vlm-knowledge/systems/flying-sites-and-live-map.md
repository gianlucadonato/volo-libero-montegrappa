---
type: system
status: current
summary: Public pages for take-offs, landings, directions and the flying area, plus a live map of pilots over Monte Grappa from the OGN feed.
sources:
  - lib/live-map.ts
  - lib/live-map-server.ts
  - app/(public)/live
  - app/(public)/decolli
  - app/(public)/atterraggi
  - app/(public)/area-volo
  - app/api/live-map
verified: 5b1dd75
updated: 2026-12-19
tags: [sites]
---
# Flying sites and live map

## What it does

Italian-route public pages: `/decolli` (take-offs), `/atterraggi` (landings),
`/area-volo` (flying area), `/directions`, with a Leaflet map. `/live` shows
aircraft currently flying over Monte Grappa.

## How it works

- Live map: server-side calls (`lib/live-map-server.ts`) to the EasyXCScore
  OGN feed; pure, client-safe helpers in `lib/live-map.ts` turn it into map
  aircraft. Area = the same centre/radius as the club map on EasyXCScore;
  beacons above 6000 m are airliners and dropped; tracks go back 8 hours.
- The live map is open to all traffic (it was members-only at first); a
  "members" filter shows only current members who entered an OGN callsign or
  FLARM id in their profile ([[current-member]]).

## Related

- [[weather-and-elmeteo]], [[i18n]] (site pages translated it/en/de).

## Decisions

Newest first; add each new decision here.

- [[2026-10-02-live-map-proxies-easyxcscore]]
