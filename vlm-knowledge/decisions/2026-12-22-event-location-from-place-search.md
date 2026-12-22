---
type: decision
status: accepted
summary: The event form has one location field with Photon place suggestions (admin-only route); the directions link is derived from the picked place's coordinates, or a Maps search for typed text, instead of being pasted by hand.
date: 2026-12-22
prs: [321]
sources:
  - lib/address-search.ts
  - app/api/places/autocomplete
  - components/forms/autocomplete-input.tsx
  - components/forms/place-autocomplete.tsx
  - lib/event-format.ts
verified: 06ffe29
updated: 2026-12-22
tags: [events, integrations]
---

# Event location from place search

## Context

The event form asked for a location name and, separately, a "location URL" the admin had to find and paste (usually a Google Maps short link). Links were often missing or pointed somewhere else than the text said. The profile form already had Photon address suggestions ([[2026-12-14-photon-address-autocomplete]]).

## Decision

- One "Luogo" field with suggestions from Photon, **without** the house/street layer filter of the profile search, so venues, landing fields and towns are found too (`searchPlaces` in `lib/address-search.ts`).
- Served by `GET /api/places/autocomplete`, **admins only**: only the event form needs it, and the public Photon instance is fair-use.
- Picking a place stores "Name, Town" and sets `locationUrl` to a Google Maps link on the place's **coordinates** (`mapsUrl` / `placeName` in `lib/event-format.ts`). Typing freely sets a Google Maps **search** for the text. Existing links are kept until the location is edited.
- `locationUrl` stays a stored column: old events and the Telegram/ICS outputs keep working unchanged.
- The combobox is one generic `AutocompleteInput`; the profile's `AddressAutocomplete` and the event's `PlaceAutocomplete` are thin wrappers.

## Alternatives considered

- **Keep the pasted URL field** — the source of the wrong and missing links.
- **Search link from the text only** — a venue name like "Garden Relais" can match the wrong place; coordinates from the pick are exact.
- **Open the route to all logged-in users** — no other caller, more fair-use exposure.

## Consequences

- Same dependency as the profile search: if Photon is down the field is a plain input and the link becomes a text search, still usable.
- A place missing from OpenStreetMap can only be typed by hand; the "Verifica sulla mappa" link lets the admin check where it points.

## Related

- System: [[events]], [[api-and-client]]
- Builds on: [[2026-12-14-photon-address-autocomplete]]
