---
type: gotcha
status: current
summary: elmeteo.it bans any IP that follows its hidden blackhole link; never crawl links from its HTML.
sources:
  - lib/elmeteo-scraper.ts
verified: 5b1dd75
updated: 2026-12-19
tags: [meteo, incident-risk]
---
# ElMeteo blackhole bot trap

## Symptom

None until it is too late: the server's IP is permanently banned by
elmeteo.it, and every forecast and map from it stops.

## Cause

elmeteo.it runs a "Blackhole for Bad Bots" plugin: `robots.txt` disallows
`/*blackhole`, and every page carries a hidden `?blackhole=<hash>` link that
no human can click. Requesting it bans the requester. The production server
has a single IP that also serves the site's own ElMeteo map feature, and the
ban does not expire.

## What to do

- Only request URLs built by `buildForecastUrl` and the login endpoint.
- Never add link discovery or follow links found in the HTML.
- Never use a crawler framework (Crawlee, Maxun…) for this site.

## Related

- [[weather-and-elmeteo]]
