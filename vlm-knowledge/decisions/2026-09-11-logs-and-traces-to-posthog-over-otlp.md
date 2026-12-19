---
type: decision
status: accepted
summary: Server logs and traces go to PostHog over OTLP, opt-in via OTEL_EXPORTER_ENABLED, with pino bridged explicitly rather than auto-instrumented.
date: 2026-09-11
prs: []
sources:
  - lib/logger.ts
  - instrumentation.ts
verified: 5b1dd75
updated: 2026-12-19
tags: [observability, posthog, logging]
---

# Logs and traces to PostHog over OTLP

## Context

Logs were meant to reach Loki through a pino transport, but `LOKI_URL` was
never set in production nor present in the env schema, so logs silently fell
back to stdout. PostHog was already used for product analytics (commit
`fbb394b`, direct to `main`).

## Decision

- Logs and traces are exported to PostHog's OTLP receiver, on the same ingestion
  host and with the same project token as the browser SDK. Export is opt-in with
  `OTEL_EXPORTER_ENABLED=true`; without it the app logs to stdout only.
- pino is bridged **explicitly**: a multistream destination emits through the
  OpenTelemetry Logs API, and a mixin stamps the active trace on every record.
- `instrumentation.ts` registers the `LoggerProvider` globally itself.

## Alternatives considered

- **`@opentelemetry/instrumentation-pino`** — it patches pino at `require` time,
  but Next bundles server code (webpack at the time) and loads `instrumentation.ts` in its
  own bundle, so pino is already loaded and the hook never fires.
- **Relying on `registerOTel`'s `logRecordProcessors`** — it never calls
  `logs.setGlobalLoggerProvider`, so records went to the no-op provider.
- **pino-loki** — dropped; it was not actually delivering anything.

## Consequences

- A log line links back to the request span that produced it.
- The Grafana/Loki/Prometheus stack lost its purpose and was later removed:
  [[2026-11-09-remove-grafana-loki-prometheus]].
- Do not "simplify" back to auto-instrumentation without checking that records
  still reach PostHog from a production build.

## Related

- System: [[observability]]
- [[2026-11-09-upload-source-maps-to-posthog]]
