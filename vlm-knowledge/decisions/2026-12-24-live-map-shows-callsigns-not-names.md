---
type: decision
status: accepted
summary: The public /live map never shows pilots' real names, members included; it labels everyone by OGN callsign or FLARM hex, as EasyXCScore's public maps do.
date: 2026-12-24
prs: [359]
sources:
  - lib/live-map.ts
  - lib/live-map-server.ts
  - schemas/live-map.ts
  - components/live-map/LiveMap.tsx
verified: b50d9fe
updated: 2026-12-24
tags: [live-map, privacy]
---

# Live map shows callsigns, not names

## Context

`/live` is public. Since the first version it labelled club members with the
first and last name from their profile, matched through the OGN callsign or
FLARM hex they entered. On 29/10/2026 EasyXCScore stopped putting pilot names
in its public feeds (live positions and SOS alerts) and shows only callsign or
hex on public maps. Our page still exposed members' names to anyone, from our
own database.

## Decision

- The live map responses carry no name: `LiveMapMember` and `LiveAircraft`
  have no `name` field, and the members query reads only `ognCallsign` and
  `ognHex`. Labels, popups, search and shared positions use the callsign or
  hex.
- The "Members" filter keeps working: membership is still a flag on each
  aircraft, just not who the member is.
- SOS alerts show the callsign or hex, as upstream sends.

## Alternatives considered

- **Keep names for members** — rejected: a public page would list who is
  flying, and where, by name.
- **Names only for logged-in members** (EasyXCScore keeps real names behind a
  login) — not done; possible later if the club wants it.

## Consequences

- A member is recognisable only by whoever knows their callsign.
- Adding names back means a logged-in variant of the members route, never the
  public one.

## Related

- System: [[flying-sites-and-live-map]]
- [[2026-10-02-live-map-proxies-easyxcscore]], [[current-member]]
