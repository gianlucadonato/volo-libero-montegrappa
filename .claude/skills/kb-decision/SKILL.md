---
name: kb-decision
description: Record a technical or product decision as an ADR in the Obsidian knowledge vault (vlm-knowledge/decisions/). Use when the user makes or confirms a decision in the conversation ("let's go with X", "we never do Y", "from now on…"), when choosing between design alternatives, or when asked to record/document a decision.
argument-hint: "[short title]"
---

# Record a decision

Read `vlm-knowledge/CLAUDE.md` first.

1. Check `vlm-knowledge/index.md` and `decisions/` for an existing decision on
   the same subject. If one exists and this changes it, the new page
   supersedes it: set the old page's `status: superseded` and
   `superseded_by: "[[<new-file>]]"`; leave its text as it was.
2. Create `decisions/YYYY-MM-DD-short-title.md` from `_templates/decision.md`
   (date = the day the decision was taken). Fill:
   - **Context**: the problem and constraints, in the user's terms.
   - **Decision**: imperative and checkable ("Memberships are granted only by
     `grantMembership`"), not a story.
   - **Alternatives considered**: what was rejected and why. If the user gave
     no reason, ask once; do not invent one.
   - **Consequences**: what it forbids or requires from future code.
   - `sources`: code paths the decision governs; `prs` when known;
     `verified`: `git rev-parse --short HEAD`.
3. Link it from the relevant `systems/` page(s) and add it to `index.md`
   under Decisions.
4. Append a `decision` entry to `log.md`, run `pnpm kb:check`.
5. If the decision is a rule every session must follow (a hard "never"), also
   suggest a one-line addition to the root `CLAUDE.md`; the vault holds the
   reasoning, `CLAUDE.md` holds the rule.
