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
  - components/live-map
verified: b50d9fe
updated: 2026-12-24
tags: [sites]
---
# Flying sites and live map

## What it does

Italian-route public pages: `/decolli` (take-offs), `/atterraggi` (landings),
`/area-volo` (flying area), `/directions`, with a Leaflet map. `/live` shows
aircraft currently flying over Monte Grappa.

## How it works

- Live map: server-side calls (`lib/live-map-server.ts`) to EasyXCScore's
  public endpoints (live positions, silent aircraft, 8 h tracks, open SOS,
  helicopters), exposed as `/api/live-map/*`; pure, client-safe helpers in
  `lib/live-map.ts` turn them into map aircraft. Area = the same centre/radius
  as the club map on EasyXCScore, also passed to the SOS and silent queries;
  beacons above 6000 m are airliners and dropped; tracks go back 8 hours.
- The live map is open to all traffic (it was members-only at first); a
  "members" filter shows only current members who entered an OGN callsign or
  FLARM id in their profile ([[current-member]]). Everyone is labelled by
  callsign or hex, never by name
  ([[2026-12-24-live-map-shows-callsigns-not-names]]).
- Playback runs 60 s behind real time and interpolates between beacons, but
  **never across a gap over 120 s**: the marker jumps to the new beacon, since
  a guessed position is worse than none for whoever is searching for a pilot.
  XCTrack positions (via XContest) arrive in batches and fade over 3 minutes
  instead of 1.
- "Out of signal" lists everyone heard in the last 8 hours who stopped
  transmitting: from the session, the members' tracks and the server's silent
  list, so a reload does not forget them. Their last positions are drawn with
  a dashed ring coloured by age (under 15 min, under 1 h, older), with
  checkboxes per band. A flight closed from the EXTK app (`extkStop`) is not
  out of signal.
- The same EXTK phone also arrives relayed on OGN under another callsign; the
  client merges entries sharing a callsign, display callsign or hex id.
- Rescue layer: helicopters within 60 km (EasyXCScore filters the area), on by
  default; adsb.fi must be credited with a link when it is shown.
- Take-offs and landing fields are drawn on `/live` from the site's own
  `config/takeoffs.ts` and `config/landings.ts` (more sites than EasyXCScore
  lists), with EasyXCScore's windsock icon (#364). A site's optional
  `outline` is its field boundary, drawn on `/live` and on the
  `/decolli`/`/atterraggi` map. The outlines were copied once from the zones
  the club drew on EasyXCScore: nothing about the sites is read from there at
  runtime, and new or changed outlines are edited in our config.

## Keeping up with EasyXCScore

`/live` is a port of EasyXCScore's club live map (`test/club-live-map.html`
plus `club-lib/` and `ogn-lib/` in that repo; its active work is not always on
`main`). It was last synced against the upstream state of 23/12/2026 (#359,
#364).

EasyXCScore's club settings (sites, zones, webcams, sponsors, news) are public
at `/api/club/<slug>`, the same call its page makes; check there before
assuming a feature can't be ported. Not ported, by choice: the webcam and
weather station, walking/landed/shuttle/bike phases and rain radar (possible
later); sponsors, club news, embed mode and the beacon-name admin (specific
to EasyXCScore's page); its tile cache (only works on its own domain).

## Related

- [[weather-and-elmeteo]], [[i18n]] (site pages translated it/en/de).

## Decisions

Newest first; add each new decision here.

- [[2026-12-24-live-map-shows-callsigns-not-names]]
- [[2026-10-02-live-map-proxies-easyxcscore]]
