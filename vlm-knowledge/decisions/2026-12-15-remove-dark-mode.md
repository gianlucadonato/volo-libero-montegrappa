---
type: decision
status: accepted
summary: The site is light-only; the theme setting, next-themes and the .dark palette were removed, while the dark custom variant stays so vendored dark: classes are inert.
date: 2026-12-15
prs: [248]
sources:
  - app/globals.css
  - app/layout.tsx
verified: 5b1dd75
updated: 2026-12-19
tags: [ui, design]
---

# Remove dark mode

## Context

The site was restyled around the club's photos and logo colours (#244, #245, #247, #249), with brand tokens and dark photo banners designed for one palette. #248 removed dark mode alongside reworking the admin area. The PR states no further reason.

## Decision

- No theme setting, no `next-themes`, no `.dark` palette; toasts are always light.
- `@custom-variant dark` stays in `app/globals.css`, so the `dark:` classes in vendored shadcn components do nothing instead of needing edits.

## Alternatives considered

Not recorded.

## Consequences

- New components need only light styles; do not add `dark:` variants.
- Bringing dark mode back means a full dark palette for the brand tokens and re-checking every restyled page.

## Related

- System: UI-wide, no single system page.
- Same restyle series: [[2026-12-15-language-banner-from-accept-language]]
