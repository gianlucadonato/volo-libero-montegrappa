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

## [2026-12-23] ingest | stable server action ids (#341 only)
- [[server-action-ids-change-per-build]]: new gotcha, from saves failing after a deploy
- [[deploy-and-environments]], [[observability]], [[2026-12-11-client-resilience-translation-and-version-skew]]: links to it only, not re-verified

## [2026-12-23] ingest | onboarding at purchase and signup flow (#351…#352, 821934c)
- [[2026-12-23-membership-page-open-gate-at-purchase]]: new decision, membership page open to everyone, button gates and resumes checkout, login dialog destination
- [[2026-12-23-new-accounts-complete-profile-logins-gated-when-needed]]: new decision, signup chains through the profile form (default end /profile), logins not forced; records the layout callback gap
- [[auth-and-onboarding]]: new "Where each path ends" section, sources, decision links
- [[memberships-and-payments]]: buying flow bullet; re-verified (#331, #348, #350 changed only UI and metadata)
- [[onboarding-status]], [[2026-11-09-require-email-verification-and-complete-profile]]: links to the new decisions, re-verified

## [2026-12-24] ingest | live map sync, signup, membership QR (#353…#361)
- [[2026-12-24-live-map-shows-callsigns-not-names]]: new decision, no real names on the public live map (#359)
- [[flying-sites-and-live-map]]: gap rule, out-of-signal list and markers, duplicate merge, helicopters, and a "Keeping up with EasyXCScore" section (what was synced, what was left out) (#359)
- [[2026-12-24-signup-reveals-existing-email]]: new decision, 422 on an existing email, enumeration accepted (#354)
- [[auth-and-onboarding]]: signup refusal bullet and decision link (#354)
- [[2026-12-23-membership-qr-verified-per-card-year]]: new decision, QR carries the card year (#355)
- [[memberships-and-payments]]: card and verification bullet, sources (#355)
- [[current-member]], [[membership-year]], [[2026-10-02-live-map-proxies-easyxcscore]]: links to the new decisions
- #353 (login modal scroll) changed no page; #356, #357, #358, #361 are Renovate updates with no behaviour change
- re-verified, unchanged: [[2026-11-09-require-email-verification-and-complete-profile]] (plus a link), [[2026-12-23-new-accounts-complete-profile-logins-gated-when-needed]], [[2026-12-23-membership-page-open-gate-at-purchase]]
- [[flying-sites-and-live-map]]: take-offs, landing fields and outlines on the maps (#364); corrected the "not ported" list, which wrongly said sites and zones depend on EasyXCScore's private settings
