---
type: decision
status: accepted
summary: openapi-typescript runs through pnpm dlx with its own pinned TypeScript 5 (the project is on TypeScript 7), and generated API files are formatted with Biome.
date: 2026-12-14
prs: [227, 235, 238]
sources:
  - package.json
  - renovate.json
  - public/openapi.json
  - types/api-client.d.ts
verified: 5b1dd75
updated: 2026-12-19
tags: [api, dependencies, tooling]
---

# Run openapi-typescript through pnpm dlx

## Context

`pnpm gen:api-client` crashed: `openapi-typescript` uses the TypeScript compiler API (`ts.factory`), which TypeScript 7 (the native port this project uses) does not ship, and it declares `typescript` only as a peer, so pnpm gave it the project's 7. #227 fixed this with a `.pnpmfile.cjs` hook, but Renovate updates the lockfile without running the hook, so every Renovate lockfile PR dropped its checksum and failed `pnpm install --frozen-lockfile` (#235). Separately, regenerated files were written with spaces, so git showed every line changed and lint-staged refused the reformatted, empty commit (#238).

## Decision

- `gen:api-client` runs openapi-typescript via `pnpm dlx` with pinned `openapi-typescript` and `typescript@5.x`; it is not a dev dependency.
- A Renovate regex manager keeps the two pinned versions current, holding TypeScript below 6.
- `pnpm openapi` and `pnpm gen:api-client` format their output with Biome.
- Routes needing auth are tagged `@auth bearer` (bare `@auth` or `@auth required` produced bogus security schemes) (#227).

## Alternatives considered

- **`.pnpmfile.cjs` `readPackage` hook (#227)** — broke every Renovate lockfile PR.
- **`packageExtensions`, scoped `overrides`, or patching the package's peer** — all left the peer resolved to TypeScript 7.
- **Patching its `typescript` imports** — would break on every release.

## Consequences

- Drop the dlx workaround once openapi-typescript supports TypeScript 7.
- After a regeneration, git diffs show only real API changes.

## Related

- System: [[api-and-client]], [[ci-and-dependencies]]
- [[2026-12-14-renovate-automerge-non-major]]
