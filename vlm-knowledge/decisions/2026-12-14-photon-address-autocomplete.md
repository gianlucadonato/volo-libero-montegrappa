---
type: decision
status: accepted
summary: Profile address autocomplete uses Photon (OpenStreetMap, free, no key) behind an authenticated API route, with PHOTON_URL to switch instance and a plain-input fallback.
date: 2026-12-14
prs: [229]
sources:
  - lib/address-search.ts
  - app/api/addresses/autocomplete
  - i18n/italian-provinces.ts
verified: 06ffe29
updated: 2026-12-22
tags: [profile, integrations]
---

# Address autocomplete with Photon

## Context

Members typed addresses by hand into street, city, zip, province and country fields (#229).

## Decision

- Autocomplete backed by [Photon](https://photon.komoot.io): OpenStreetMap data, worldwide, free, no API key.
- Called through `GET /api/addresses/autocomplete`, for logged-in users only (`lib/address-search.ts`); results near the club rank first. `PHOTON_URL` can point to another instance.
- Italian provinces map to the two-letter code (`i18n/italian-provinces.ts`, handling OSM name variants); house numbers follow each country's convention; a typed house number missing from OSM is kept.
- If Photon fails, the field is a plain text input. The dropdown shows the OpenStreetMap attribution the licence requires.

## Alternatives considered

Not recorded.

## Consequences

- Depends on a free public instance; if it rate-limits or disappears, set `PHOTON_URL` to a self-hosted one.
- OSM data gaps (missing house numbers, generic zip codes) show up as imperfect suggestions; the form still accepts manual input.

## Related

- System: [[auth-and-onboarding]], [[api-and-client]]
- Extended to event locations by [[2026-12-22-event-location-from-place-search]]
