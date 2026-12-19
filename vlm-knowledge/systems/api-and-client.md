---
type: system
status: current
summary: Route handlers with a fixed shape and JSDoc annotations that generate OpenAPI and a typed openapi-fetch client.
sources:
  - app/api
  - helpers/APIErrorResponse.ts
  - lib/api-client.ts
  - hooks/use-query-api.ts
  - openapi-gen.config.json
verified: 5b1dd75
updated: 2026-12-19
tags: [api]
---
# API and typed client

## How it works

- Each `app/api/**/route.ts`: session via `auth.api.getSession({ headers })`,
  401 via `APIErrorResponse(Boom.unauthorized())`, Zod-validated input,
  `Response.json(...)`.
- JSDoc (`@openapi`, `@auth`, `@response`, `@pathParams`) → `pnpm openapi` →
  `public/openapi.json` → `pnpm gen:api-client` → `types/api-client.d.ts`.
  Docs render at `/api-docs`.
- The frontend calls the API only through `lib/api-client.ts` and
  `hooks/use-query-api.ts`, so a changed route breaks the typecheck, not production.

## Invariants

- Regenerate the client whenever a route's annotations change.
- Auth is enforced in each route; `proxy.ts` does not protect `/api/*` ([[auth-and-onboarding]]).

## Decisions

Newest first; add each new decision here.

- [[2026-12-14-remove-public-user-listing-api]]
- [[2026-12-14-photon-address-autocomplete]]
- [[2026-12-14-openapi-typescript-via-pnpm-dlx]]
- [[2026-10-02-live-map-proxies-easyxcscore]]
