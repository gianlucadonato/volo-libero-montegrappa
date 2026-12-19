---
name: kb-lint
description: Health check and repair of the Obsidian knowledge vault (vlm-knowledge/) — stale pages whose code changed, broken wikilinks, orphans, pages missing from the index, contradictions. Use when the SessionStart hook reports vault problems, or when the user asks to lint, clean up or verify the vault.
---

# Lint the knowledge vault

Read `vlm-knowledge/CLAUDE.md` first.

1. Run `pnpm kb:check` (full report).
2. **Stale pages**: for each, read the listed commits (`git show --stat <sha>`,
   and the diff of the page's `sources` since `verified`). If the page is still
   accurate, only bump `verified`/`updated`. If not, fix the text; if a
   decision no longer holds, do not rewrite it: mark it `superseded` and write
   the new decision (or flag it to the user when the reason is unknown).
3. **Missing sources**: the file moved or was deleted: find where
   (`git log --diff-filter=DR --summary -- <path>`) and update `sources` and
   the text.
4. **Broken links / not in index / orphans**: fix the link, add the index
   line, or link the orphan from its system page.
5. **Beyond the script** (read the pages): contradictions between pages,
   claims that conflict with `CLAUDE.md` or the code, concepts mentioned on
   several pages without their own page, pages over ~150 lines to split.
6. Rerun `pnpm kb:check` until clean, append a `lint` entry to `log.md`
   listing what changed, and tell the user anything you could not resolve.
