---
type: decision
status: accepted
summary: Heavy public assets (XC task files, media, covers) live on a public S3 bucket; private uploads such as IGC tracks stay on R2.
date: 2026-09-10
prs: []
sources:
  - lib/xc-assets.ts
  - lib/s3.ts
  - lib/r2.ts
  - scripts/uploadXcPublicAssets.ts
verified: 5b1dd75
updated: 2026-12-19
tags: [storage, s3, r2, xc]
---

# Public assets on S3, private uploads on R2

## Context

XC task maps, QR codes and `.tsk`/`.xctsk` files (~116 MB), plus videos,
waypoint archives and location photos, sat in `public/` and ended up in every
Docker image (`public/` was 247 MB). Commits `bc39201` and `4ac0605` (direct to
`main`) moved them out.

## Decision

- Public downloads are served from a **public S3 bucket**: XC task assets under
  the `xcmontegrappa/` prefix, other media under `media/`, and later event covers
  and news images (see [[2026-09-29-event-covers-in-the-public-bucket]]).
- **R2 stays private** and holds the members' uploads (IGC tracks under
  `uploads/`).
- `lib/xc-assets.ts` maps stored URLs to object keys and rejects paths outside
  the XC prefix.

## Alternatives considered

- **Public R2 bucket** — R2 public access applies to the whole bucket, with no
  per-prefix scoping, and the same bucket holds the members' IGC tracks. On the
  free plan there was no mitigation (a custom domain needs the zone on
  Cloudflare; `r2.dev` is for development only).
- **Keep files in `public/`** — bloats every image.

## Consequences

- Images are much smaller; heavy media no longer ships with the app.
- Cross-origin downloads ignore `<a download>`, so the XC QR/task download goes
  through a blob.
- The public bucket's name says "xc" but it now holds non-XC media; the
  `media/` prefix marks the split.
- Anything that must stay private goes to R2, never to the public bucket.

## Related

- System: [[xc-montegrappa]], [[deploy-and-environments]]
