---
type: decision
status: accepted
summary: Structured pino logs shipped to PostHog are the only server telemetry; errors, 4xx refusals and key user actions are logged, and the unused Prometheus metrics were removed.
date: 2026-12-11
prs: [162, 176]
sources:
  - lib/logger.ts
  - instrumentation.ts
  - helpers/APIErrorResponse.ts
  - auth.ts
verified: 5b1dd75
updated: 2026-12-19
tags: [observability, logging]
---

# Logs in PostHog are the telemetry; no Prometheus metrics

## Context

The server sent little to PostHog (#162), and much of it was empty: pino only serialises errors under `err`, so every `logger.error({ error }, ...)` wrote `"error": {}`, including in `APIErrorResponse`, the 500 path of every route. Uncaught errors in pages, actions and route handlers only reached stdout. Meanwhile nothing had scraped `/api/metrics` since the Grafana/Prometheus stack was removed; the only metrics left were Stripe counters that the logs already covered (#176).

## Decision

- `lib/logger.ts` serialises `error` like `err`, and redacts `password`, `token` and auth/cookie headers as a safety net.
- `onRequestError` in `instrumentation.ts` logs every uncaught server error with path, route type and React digest; the query string is stripped because it can carry reset or verification tokens.
- `APIErrorResponse` logs Boom 5xx as errors and 4xx refusals at info, so support can see why a request was refused. 401 is not logged: every logged-out visitor causes one.
- Key user actions are logged (auth events, XC uploads and reviews, event registrations, news changes, profile updates). Profile updates log field names only, never values. Failed sign-ins include the typed email, because it is the only way to trace a failed login; never the password.
- Server code uses the logger, not `console.*`; CLI scripts keep `console`.
- `lib/metrics.ts`, `/api/metrics`, the metric calls and `prom-client` are removed.

## Alternatives considered

- **Keep Prometheus metrics alongside logs** — nothing consumed them, and the logs carry the same information.

## Consequences

- New server code should log through `lib/logger.ts` with the error under `error` or `err`, and avoid personal values in log fields.
- Logging the email on auth failures is a deliberate trade-off; revisit if log retention or access changes.
- Dashboards or alerts must be built from logs; there is no metrics endpoint to scrape.

## Related

- System: [[observability]], [[auth-and-onboarding]]
- Follows [[2026-11-09-remove-grafana-loki-prometheus]], [[2026-09-11-logs-and-traces-to-posthog-over-otlp]]
- [[2026-12-11-turbopack-builds-without-layer-cache]]
