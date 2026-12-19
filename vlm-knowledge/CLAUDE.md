# Vault schema

This folder is an **Obsidian vault**, not code. It is the project's long-form
memory: why the code is the way it is, how the pieces fit, how to operate it,
and what has bitten us. Humans read it in Obsidian; Claude reads and maintains
it. The pattern is Karpathy's "LLM wiki": raw sources → a wiki the LLM keeps up
to date → this schema.

## Layers

1. **Raw sources** (read, never copied wholesale): the code, `git log`, merged
   PRs (`gh pr view <n>`), `README.md`, `docs/`, and notes the user drops in
   `inbox/`. The code is the source of truth for *what*; the vault records
   *why*, *how it fits* and *what to watch out for*.
2. **The wiki**: every other `.md` file here. Claude writes it, the user reviews it.
3. **The schema**: this file.

## Folders and page types

| Folder | `type` | One page per | Holds |
| --- | --- | --- | --- |
| `systems/` | `system` | subsystem (auth, memberships, XC…) | how it works, main files, invariants, links to its decisions and gotchas |
| `decisions/` | `decision` | decision | ADR: context, decision, alternatives, consequences |
| `concepts/` | `concept` | domain term | what the club/domain word means and where it lives in code |
| `runbooks/` | `runbook` | operation | step-by-step procedure (deploy, rollback, yearly tasks) |
| `gotchas/` | `gotcha` | trap | symptom → cause → what to do |
| `inbox/` | – | – | raw notes from the user, any language, gitignored. Ingest, then delete |
| `_templates/` | – | – | Obsidian templates, one per type |

Top-level: `index.md` (catalog, read first), `log.md` (append-only history),
`overview.md` (one-page map of the project), `decisions.base` (Obsidian Bases
table of decisions).

## Frontmatter (required on every wiki page)

```yaml
---
type: system | decision | concept | runbook | gotcha | overview
status: current | stale | draft          # decisions: accepted | superseded | proposed
summary: One line, also used in index.md
sources:                                  # repo paths (files or dirs) this page describes
  - lib/stripe.ts
  - app/api/stripe
verified: 5b1dd75                         # commit the page was last checked against
updated: 2026-12-19
tags: [payments]
---
```

Decisions add `date:` (when it was decided), `prs: [174]`, and when replaced,
`superseded_by: "[[2026-12-11-other-decision]]"`. Use `sources: []` for pages
not tied to code (rare).

`pnpm kb:check` uses `sources` + `verified`: if any source path has commits
after `verified`, the page is reported **stale**. After re-checking a page
against the code, bump `verified` to the current short SHA and `updated` to
today, even when nothing in the text changed.

## Writing rules

- **English only**, like the rest of the repo. Inbox notes may be in Italian;
  the pages written from them are English.
- **The repo is public.** No secrets, tokens, internal IDs (Dokploy app IDs,
  webhook URLs), IP addresses, member names, emails or member counts. Name the
  env var, never its value.
- File names: `kebab-case.md`. Decisions: `YYYY-MM-DD-short-title.md` (date of
  the decision). The H1 is the human title.
- Link with `[[wikilinks]]` (file name without `.md`), generously: each page
  links to its system, related decisions, concepts and gotchas. Never convert
  wikilinks to Markdown links. Link code as backticked repo paths
  (`lib/stripe.ts`), PRs as `#174`.
- Say what the code does not: the reason, the rejected alternative, the
  incident that caused it. Do not restate code line by line, do not copy
  `CLAUDE.md`; link or summarise instead.
- Short pages. One idea per page; split when a page passes ~150 lines.
- When something stops being true, update the page; do not append
  contradictions. Decisions are never rewritten: mark them `superseded` and
  link the new one.

## Operations

- **Query**: read `index.md`, then only the pages it points to. Check the
  page's `verified` against the code before relying on a detail that matters.
  A good answer that took real digging should become a page.
- **Ingest** (`/kb-ingest`): from PRs/commits since the last ingest in
  `log.md`, a PR number, a topic, the current conversation or `inbox/`. Touch
  every page the change affects, create new ones, update `index.md`, append to
  `log.md`.
- **Decide** (`/kb-decision`): record a decision taken in the conversation as an ADR.
- **Lint** (`/kb-lint`): run `pnpm kb:check`, then fix stale pages,
  broken links, orphans and contradictions; log it.

## log.md format

Append at the end, newest last, one heading per operation:

```
## [2026-12-19] ingest | PR #252 Flycard coupons
- updated [[memberships-and-payments]], added [[2026-12-18-flycard-coupons-per-year]]
```

Kinds: `ingest`, `decision`, `lint`, `query`, `bootstrap`.
`grep "^## \[" vlm-knowledge/log.md | tail -5` shows recent activity; the last
`ingest` entry names the last PR/commit ingested.
