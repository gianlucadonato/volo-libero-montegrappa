---
type: gotcha
status: current
summary: A Dokploy schedule without a timezone runs in UTC, an hour off from Italy for half the year.
sources:
  - docs/elmeteo-scraper.md
verified: 5b1dd75
updated: 2026-12-19
tags: [infra, meteo]
---
# Dokploy schedules default to UTC

## Symptom

A scheduled job (the ElMeteo scrape) runs an hour early or late depending on
daylight saving, missing the source's publish time.

## Cause

Dokploy treats a schedule with no timezone as UTC.

## What to do

Always set the schedule's timezone field to `Europe/Rome` and write the cron
in Italian time. See `docs/elmeteo-scraper.md`.

## Related

- [[weather-and-elmeteo]], [[2026-09-24-elmeteo-forecast-scrape-on-a-schedule]]
