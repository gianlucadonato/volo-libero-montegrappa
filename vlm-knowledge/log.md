---
type: log
summary: Append-only history of vault operations; the last ingest names the last PR ingested.
updated: 2026-12-19
---

# Log

Newest last. `grep "^## \[" vlm-knowledge/log.md | tail -5`

## [2026-12-19] bootstrap | vault created, PRs #1–#252 ingested (HEAD 5b1dd75)
- schema `CLAUDE.md`, templates, `decisions.base`, `knowledge.base`, `pnpm kb:check`, skills `/kb-ingest` `/kb-decision` `/kb-lint`
- systems, concepts, runbooks from root `CLAUDE.md`, `README.md`, `docs/` and the code
- gotchas and deploy/preview/membership-year knowledge moved from Claude's private memory notes into the vault
- decisions mined from every merged non-Renovate PR
