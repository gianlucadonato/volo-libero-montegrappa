---
type: system
status: current
summary: pino logs to stdout and PostHog Logs via OpenTelemetry, PostHog analytics and source-mapped errors; no Prometheus/Grafana.
sources:
  - lib/logger.ts
  - instrumentation.ts
  - instrumentation-client.ts
  - helpers/APIErrorResponse.ts
verified: 5b1dd75
updated: 2026-12-19
tags: [observability]
---
# Observability

## What it does

Logs, analytics and error tracking, all in PostHog.

## How it works

- `lib/logger.ts` (server-only): pino JSON to stdout plus an OpenTelemetry
  bridge to PostHog Logs when `OTEL_EXPORTER_ENABLED=true`. Service name
  distinguishes production from preview.
- API errors go through `helpers/APIErrorResponse.ts` (Boom + request id).
- Source maps are uploaded to PostHog for readable stack traces; the server
  bundle keeps function names for the same reason.
- Preview shares the production PostHog project; preview browser traffic is
  excluded by a host filter.

## Invariants

- No `/api/metrics`, no Prometheus/Grafana/Loki: removed; logs carry the same information.
- Mostly API routes log, so "no logs in PostHog" usually means no traffic,
  not a broken exporter.

## Gotchas

- [[server-action-ids-change-per-build]]: these errors reach only the container's stdout

## Decisions

Newest first; add each new decision here.

- [[2026-12-11-turbopack-builds-without-layer-cache]]
- [[2026-12-11-logs-in-posthog-replace-metrics]]
- [[2026-12-11-client-resilience-translation-and-version-skew]]
- [[2026-11-10-email-send-failures-logged-not-thrown]]
- [[2026-11-09-upload-source-maps-to-posthog]]
- [[2026-11-09-remove-grafana-loki-prometheus]]
- [[2026-09-11-logs-and-traces-to-posthog-over-otlp]]
