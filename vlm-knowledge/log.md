---
type: log
summary: Append-only history of vault operations; the last ingest names the last PR ingested.
updated: 2026-12-22
---

# Log

Newest last. `grep "^## \[" vlm-knowledge/log.md | tail -5`

## [2026-12-19] bootstrap | vault created, PRs #1–#252 ingested (HEAD 5b1dd75)
- schema `CLAUDE.md`, templates, `decisions.base`, `knowledge.base`, `pnpm kb:check`, skills `/kb-ingest` `/kb-decision` `/kb-lint`
- systems, concepts, runbooks from root `CLAUDE.md`, `README.md`, `docs/` and the code
- gotchas and deploy/preview/membership-year knowledge moved from Claude's private memory notes into the vault
- decisions mined from every merged non-Renovate PR

## [2026-12-22] ingest | events restyle and place search (#321)
- [[2026-12-22-event-location-from-place-search]]: new decision, location field with Photon places and derived directions link
- [[lexical-editor-hydration-mismatch]]: new gotcha, editor loaded client-only
- [[events]]: pages, `lib/event-format.ts`, empty-HTML and "past" invariants, links to the above
- [[2026-12-14-photon-address-autocomplete]]: related link to the new decision only
- re-verified, unchanged: [[api-and-client]], [[data-layer]], [[i18n]], [[2026-12-14-remove-public-user-listing-api]]
