---
type: decision
status: accepted
summary: Profile dates are stored as Postgres date columns (UTC midnight); forms, onboarding and the API keep dd/mm/yyyy strings, converted at the edges and never through a Date.
date: 2026-12-14
prs: [221, 222, 226, 230]
sources:
  - lib/italian-date.ts
  - actions/updateUser.ts
  - components/forms/user-form.tsx
  - components/forms/date-input.tsx
  - prisma/schema.prisma
verified: 5b1dd75
updated: 2026-12-19
tags: [users, database, forms]
---

# Date columns for profile dates

## Context

Birth date, VDS release date and medical exam expiry were `dd/mm/yyyy` strings. The profile form ran them through `new Date(value)`, which reads `mm/dd/yyyy`: every save turned a day above 12 into `Invalid Date` and silently swapped day and month otherwise (#221). Text masks then shifted digits when editing in the middle (#230).

## Decision

- New `date` columns `birth_date`, `vds_released_on`, `medical_exam_valid_until` (expand #222, contract #226 dropped the strings).
- Mapping: strict `dd/mm/yyyy` with a real day and a plausible year per field; anything else becomes NULL rather than failing the migration.
- `parseItalianDate` returns UTC midnight, so the stored day never depends on the server time zone; it uses `setUTCFullYear` so years below 100 are not mapped to the 1900s.
- The form, onboarding check and API keep their `dd/mm/yyyy` fields; `lib/italian-date.ts` converts at the edges, so API consumers saw no change.
- Inputs are native `<input type="date">` (and `type="time"` for event times), limited to plausible ranges; conversion is textual, never through a `Date`.

## Alternatives considered

- **Keep strings and only fix the form** — #221 did that first, but bad values could not be told apart and validation lived in several places.
- **Text input masks** — broke on mid-field edits; removed with `use-mask-input`.

## Consequences

- Values that were unreadable were nulled; those users re-enter them in their profile.
- Never parse these strings with `new Date()`; use the helpers in `lib/italian-date.ts`.

## Related

- System: [[auth-and-onboarding]], [[data-layer]]
- [[2026-12-11-expand-contract-migrations]]
