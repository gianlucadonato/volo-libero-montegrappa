---
type: gotcha
status: current
summary: The Lexical event editor throws a hydration mismatch when server-rendered with content; it is loaded client-only with next/dynamic.
sources:
  - components/blocks/editor-00/editor.tsx
  - components/forms/event-form.tsx
verified: 06ffe29
updated: 2026-12-22
tags: [events, react]
---
# Lexical editor hydration mismatch

## Symptom

Opening `/events/<id>/edit` logs "Hydration failed because the server rendered HTML didn't match the client", pointing at the editor placeholder (`<div aria-hidden="true">`). The create page, with an empty editor, is fine.

## Cause

`HtmlValueSyncPlugin` loads the saved HTML into the editor in an effect. On the client that effect can run before the placeholder's part of the tree hydrates, so the client sees a non-empty editor (no placeholder) while the server rendered an empty one (placeholder). It only surfaced in #321, when the edit form started rendering on the server with the event already loaded; before, it was fetched client-side.

## What to do

Keep the editor client-only: `event-form.tsx` imports it with `next/dynamic` and `ssr: false`, with a skeleton while it loads. Do not switch it back to a static import. Any new page that renders `components/blocks/editor-00/editor.tsx` with initial content needs the same.

## Related

- System: [[events]]
