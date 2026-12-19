---
type: decision
status: accepted
summary: The ElMeteo forecast-table scrape runs on a Dokploy schedule just after the source's fixed publish times, not on the webcam uploader's ping.
date: 2026-09-24
prs: []
sources:
  - app/api/elmeteo/forecasts/refresh/route.ts
  - lib/elmeteo-forecast-refresh.ts
  - store/elmeteo-forecasts.ts
  - docs/elmeteo-scraper.md
verified: 5b1dd75
updated: 2026-12-19
tags: [weather, elmeteo, scraping]
---

# ElMeteo forecast scrape on a schedule

## Context

The take-off forecast tables from elmeteo.it are scraped into Postgres, one row
per site, day and hour, upserted because the source republishes corrected
forecasts (commit `c024c2d`). At first the scrape hung off `POST /api/elmeteo`,
the ping the map uploader sends when it finishes a run, on the theory that it
marked a fresh publish. It did not: the uploader knows nothing about when
elmeteo.it recomputes its tables, it fired four times a day unaligned with any
publish, and an uploader outage would have taken the forecasts down too
(commit `d0b124b`).

## Decision

- The source publishes on a fixed timetable (morning and evening, Rome time) and
  stamps each publish, stored as `sourceUpdatedAt`. A Dokploy schedule calls
  `/api/elmeteo/forecasts/refresh?trigger=schedule` a minute after each publish.
- The schedule must name the `Europe/Rome` timezone; Dokploy defaults to UTC,
  which would drift an hour off the publish twice a year.
- The endpoint is the only trigger; manual runs (backfill, deploy check) call it
  without `trigger=schedule`, which only tags the logs.
- The uploader ping keeps its own S3 retention cleanup.

## Alternatives considered

- **Trigger on the uploader's ping** — tried first; rejected for the reasons in
  Context.

## Consequences

- Each publish is collected exactly once; `sourceUpdatedAt` shows whether the
  schedule lands after the publish. `docs/elmeteo-scraper.md` holds the cron and
  how to verify it.
- Only URLs built from the site catalogue are requested; links in fetched HTML
  must never be followed (the site runs a bot trap that bans the IP).

## Related

- System: [[weather-and-elmeteo]], [[deploy-and-environments]]
