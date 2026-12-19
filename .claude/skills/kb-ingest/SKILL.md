---
name: kb-ingest
description: Update the Obsidian knowledge vault (vlm-knowledge/) from merged PRs and commits, a specific PR, a topic, the current conversation, or the notes in vlm-knowledge/inbox/. Use after merging work that changes behaviour, architecture, operations or a decision, or when the user says "update the vault/docs/knowledge".
argument-hint: "[since-last | #<pr> | <topic> | conversation | inbox]"
---

# Ingest into the knowledge vault

Read `vlm-knowledge/CLAUDE.md` first and follow it: page types, frontmatter,
naming, and the rule that the repo is public (no secrets, IDs, personal data).

## 1. Pick the source

Argument (default `since-last`):

- `since-last`: find the last ingest in the log
  (`grep "^## \[" vlm-knowledge/log.md | grep -E "ingest|bootstrap" | tail -1`)
  and list what merged after it:
  `gh pr list --state merged --search "merged:>=<date>" --limit 100 --json number,title,author,mergedAt`.
  Skip dependency bots (Renovate) unless the update changed behaviour or
  needed code changes. Also check `git log --oneline <last-sha>..HEAD` for
  direct commits.
- `#<pr>`: that PR only: `gh pr view <n> --json title,body,files,mergedAt` and
  `gh pr diff <n>` when the body is not enough.
- `<topic>`: re-derive the topic's pages from the current code.
- `conversation`: what was learned or decided in this session.
- `inbox`: each file in `vlm-knowledge/inbox/` except `README.md`.

## 2. For each source, decide what it changes

Ask of every PR/note: did it

- **decide something** with a reason or a rejected alternative? → new page in
  `decisions/` (template `_templates/decision.md`); if it replaces an earlier
  decision, set the old one `status: superseded` + `superseded_by`.
- **change how a subsystem works**? → update its `systems/` page (create it if
  the subsystem has none).
- **introduce a domain term**? → `concepts/`.
- **add or change an operation** (deploy, yearly task, script to run)? → `runbooks/`.
- **come from an incident or trap**? → `gotchas/`.

Most small PRs change one or two pages; plenty change none (pure refactors,
copy fixes): that is fine, just say so in the log entry.

Before writing a detail, check it against the current code, not just the PR:
later PRs may have changed it.

## 3. Write

- Edit existing pages in place; keep them true rather than appending history.
- For each page you touched or verified, set `verified:` to
  `git rev-parse --short HEAD` and `updated:` to today.
- Add new pages to `index.md` under the right heading, one line each:
  `- [[file-name]]: summary`.
- Add wikilinks both ways (system ↔ decision ↔ gotcha ↔ concept).
- For `inbox`: delete each note once its content lives in pages.

## 4. Log and check

Append to `vlm-knowledge/log.md`:

```
## [YYYY-MM-DD] ingest | <what> (<first>…<last PR or sha>)
- <page links touched and why, one line each>
```

Then run `pnpm kb:check` and fix what you introduced (broken links, missing
index entries). Report to the user which pages changed, and any decision you
inferred rather than read, so they can confirm it.
