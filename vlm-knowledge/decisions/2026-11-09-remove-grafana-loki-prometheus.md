---
type: decision
status: accepted
summary: The self-hosted Grafana/Loki/Prometheus stack was deleted; PostHog (logs, traces, errors) is the only observability backend.
date: 2026-11-09
prs: [91]
sources:
  - lib/logger.ts
  - instrumentation.ts
verified: 5b1dd75
updated: 2026-12-19
tags: [observability, posthog]
---

# Remove the Grafana/Loki/Prometheus stack

## Context

Since logs started going to PostHog over OTLP
([[2026-09-11-logs-and-traces-to-posthog-over-otlp]]), the compose stack in
`docker/` only fed Prometheus dashboards. It was not deployed and Renovate kept
opening PRs for its images. Earlier (commit `61f726e`) the stack had been found
mostly monitoring itself: the Loki and Prometheus self-scrapes produced about
98% of all series and grew the Prometheus volume to 21 GB.

## Decision

Delete the observability compose file and its Grafana, Loki and Prometheus
configs (#91). PostHog is the single backend: logs, traces and error tracking.
The app-side Prometheus metrics (`lib/metrics.ts`, `/api/metrics`) were kept by
#91 and removed later in #176, since the logs carry the same information.

## Alternatives considered

Not recorded.

## Consequences

- Fewer moving parts and no Renovate noise for unused images.
- The deleted Prometheus config had held a production token in plain text in git
  history; it had to be rotated (deleting a file does not remove it from history).
- There are no metrics dashboards; questions are answered from PostHog logs.

## Related

- System: [[observability]], [[ci-and-dependencies]]
- Follow-up: [[2026-12-11-logs-in-posthog-replace-metrics]]
