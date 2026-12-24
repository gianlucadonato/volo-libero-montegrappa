---
type: decision
status: accepted
summary: The /live map proxies EasyXCScore's public OGN endpoints and keeps no tracking state; it opens on all traffic, with members as an opt-in filter.
date: 2026-10-02
prs: [13, 15]
sources:
  - lib/live-map-server.ts
  - lib/live-map.ts
  - app/api/live-map
  - components/live-map/LiveMap.tsx
verified: b50d9fe
updated: 2026-12-24
tags: [live-map, ogn, flying-sites]
---

# Live map proxies EasyXCScore

## Context

EasyXCScore already had a club live map of OGN traffic over the Grappa with a
members filter. The club wanted the same map on its own site (#13).

## Decision

- `/live` reproduces the map on Leaflet and gets OGN data by proxying
  EasyXCScore's public endpoints through `/api/live-map/*`. The site keeps no
  tracking state: no tables, no background process.
- "Members" = users with a current membership who entered an OGN callsign or
  FLARM hex in their profile, matched with or without the tracker prefix.
- The map opens on **all traffic** (#15); `?scope=members` opens it on members.
  Few members had filled in a callsign, so opening on members usually showed an
  empty map.

## Alternatives considered

- **Open on members by default** — the first version; changed in #15 because
  the members view was usually empty.

## Consequences

- The page depends on easyxcscore.com; when it is down the map shows a
  "data unavailable, retrying" banner.
- Some EasyXCScore features were not ported (AGL needs an EasyXCScore-only
  endpoint).

## Related

- System: [[flying-sites-and-live-map]], [[api-and-client]]
- [[2026-12-24-live-map-shows-callsigns-not-names]]
