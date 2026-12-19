---
type: system
status: current
summary: Meteo pages: ElMeteo hourly take-off forecasts scraped behind a login, forecast map images cached on a volume.
sources:
  - lib/elmeteo-scraper.ts
  - lib/elmeteo-images.ts
  - lib/elmeteo-forecast.ts
  - app/api/elmeteo
  - app/(public)/meteo
  - docs/elmeteo-scraper.md
  - scripts/scrapeElmeteoForecasts.ts
verified: 5b1dd75
updated: 2026-12-19
tags: [meteo]
---
# Weather and ElMeteo

## What it does

`/meteo` shows the club's take-off forecasts from elmeteo.it (two weeks of
hourly navigation) without sending pilots to an external login.

## How it works

Full design in `docs/elmeteo-scraper.md`. In short: a token-protected endpoint
triggers a scrape of six take-offs × three days into `elmeteo_forecasts`;
without credentials only the two public take-offs are collected, so a
password change degrades the feature instead of breaking it. Forecast map
images are cached on a host volume (`ELMETEO_CACHE_DIR`).

## Invariants

- Only URLs built by `buildForecastUrl` and the login endpoint are ever
  requested. No link discovery, no crawler frameworks: see
  [[elmeteo-blackhole-bot-trap]].
- The scrape token is separate from the uploader token, which can trigger deletions.

## Gotchas

- [[elmeteo-blackhole-bot-trap]]
- [[elmeteo-cache-volume-permissions]]
- [[dokploy-schedule-defaults-to-utc]]

## Decisions

Newest first; add each new decision here.

- [[2026-09-24-elmeteo-forecast-scrape-on-a-schedule]]
