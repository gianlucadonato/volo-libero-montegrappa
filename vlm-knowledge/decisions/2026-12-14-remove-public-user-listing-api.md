---
type: decision
status: accepted
summary: GET /api/users was removed because it exposed every account's personal data to any logged-in user; user listings exist only server-side for admins.
date: 2026-12-14
prs: [228]
sources:
  - actions/getUsers.ts
  - public/openapi.json
verified: 5b1dd75
updated: 2026-12-19
tags: [api, security, users]
---

# No public user listing API

## Context

`GET /api/users` returned every account's name, email, XContest ID, OGN callsign and timestamps to any logged-in user, including through a bearer token, so anyone who signed up could scrape it (#228, flagged in #218). Nothing in the repo called it.

## Decision

- The route is deleted; the OpenAPI spec and generated client were regenerated.
- `actions/getUsers` stays, called server-side by the admin users page only.

## Alternatives considered

- **Restrict the route to admins** — not chosen: nothing used it, and the admin page reads data server-side.

## Consequences

- Any unknown external client now gets a 404 (production logs could not confirm whether one existed).
- A future API exposing user data must check the admin role and return the minimum fields.

## Related

- System: [[api-and-client]], [[auth-and-onboarding]]
