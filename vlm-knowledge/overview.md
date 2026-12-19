---
type: overview
status: current
summary: One-page map of the project, its users, systems and the yearly rhythm.
sources: []
updated: 2026-12-19
tags: []
---

# Volo Libero Montegrappa: overview

Website and member platform of a paragliding and hang-gliding club at Monte
Grappa (Borso del Grappa). Run by volunteers, maintained mostly by one
developer with AI agents, so the code favours **few moving parts, explicit
rules and things that fail loudly**.

## Who uses it

- **Visitors and pilots** (Italian first, English and German UI): flying
  sites, weather, news, events, the live map.
- **Members** (soci, see [[current-member]]): yearly membership, card with QR
  verification, members-only events.
- **XC pilots**: the XC Montegrappa certificate.
- **Admins**: news, events, payments, users, XC data.

## Systems

| Area | Page |
| --- | --- |
| Accounts, verification, profile gate | [[auth-and-onboarding]] |
| Membership sales, Stripe, coupons | [[memberships-and-payments]] |
| XC certificate | [[xc-montegrappa]] |
| News | [[news]] |
| Events and calendar | [[events]] |
| Weather | [[weather-and-elmeteo]] |
| Sites and live map | [[flying-sites-and-live-map]] |
| Database and data access | [[data-layer]] |
| API and typed client | [[api-and-client]] |
| Languages | [[i18n]] |
| Build, deploy, environments | [[deploy-and-environments]] |
| Logs, analytics, errors | [[observability]] |
| CI, Renovate | [[ci-and-dependencies]] |

## The yearly rhythm

Two years that do not turn over together: [[xc-season]] (Oct–Sep, automatic)
and [[membership-year]] (calendar year, switched by hand). Operations:
[[new-xc-season]] around 1 October, [[open-membership-year]] in December.

## Where things are decided

Every lasting choice has an ADR in `decisions/`; browse them in
[[decisions.base]] or from [[index]].
