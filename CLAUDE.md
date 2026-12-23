# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project

Website and member platform for **Volo Libero Montegrappa**, a paragliding club. The public site (in Italian) covers flying sites, weather, news, and events; the member area handles registration, Stripe-based memberships, and the **XC Montegrappa** cross-country competition. Next.js 16 (App Router) + React 19 + TypeScript, Prisma 7 / PostgreSQL, better-auth, Tailwind v4 + shadcn, BlockNote for the news and event editor.

## Commands

```bash
pnpm dev               # dev server (webpack); pnpm dev:turbo for turbopack
pnpm build             # production build
pnpm typecheck         # tsc --noEmit
pnpm lint              # biome check .
pnpm lint:fix          # biome check . --write --unsafe
pnpm format            # biome format . --write
pnpm test              # vitest run (all tests)
pnpm exec vitest run tests/api/xc/tasks/upload.test.ts   # single test file
pnpm exec vitest run -t "test name"                      # single test by name

# Database (Prisma)
pnpm db:migrate <name> # prisma migrate dev --name <name>
pnpm db:generate       # prisma generate (regenerate the client)
pnpm db:deploy         # apply migrations (prod)
pnpm db:studio
pnpm db:sync           # copy production into LOCAL_DATABASE_URL; --db-sync-from/--db-sync-to=production|preview|local
pnpm db:seed:xc-tasks  # seed XC tasks; db:seed:xc-progress for progress

# OpenAPI / typed API client
pnpm openapi           # generate public/openapi.json from route JSDoc annotations
pnpm gen:api-client    # openapi + regenerate types/api-client.d.ts

pnpm tsx scripts/foo.ts  # run a one-off script with .env loaded
pnpm prod <script> [args]  # run a package script against prod through an SSH tunnel (PRODUCTION_DATABASE_URL, see README)
pnpm preview <script> [args]  # same, against the preview environment's database (PREVIEW_DATABASE_URL)
```

Husky enforces quality gates: **pre-commit** runs lint-staged (Biome), **pre-push** runs `typecheck` + `test`.

## Conventions

- **Biome** handles lint/format: **tabs**, double quotes, organized imports. Linting is **disabled** for `components/ui/**` (shadcn) and `prisma/generated/**` — don't try to fix lint there.
- Path alias `@/*` maps to the repo root.
- **Env vars**: import the validated `env` from `@/env` (typed via `@t3-oss/env-nextjs` + Zod), not `process.env` directly. `VLM_ENV` is the app environment flag, **not** `NODE_ENV`. Exception: code that runs in the browser bundle must use `NEXT_PUBLIC_*` since server-only vars are undefined client-side.
- Modules marked `import "server-only"` (`lib/logger.ts`, `lib/session.ts`) must never be imported into client components.
- **English everywhere in the repo**, without exception: commit messages, code comments, identifiers, docs, PR descriptions, log and error messages. This holds even when the conversation with the author is in Italian, and even though older commits in the log are Italian — do not match them. The only Italian in the repo is user-facing content: UI strings in `messages/it.json`, the static pages under `content/pages/`, and the Italian public route segments.

## Knowledge vault (`vlm-knowledge/`)

An Obsidian vault holding what the code cannot say: **why** things are this way (`decisions/`, one ADR each), how subsystems fit (`systems/`), domain terms (`concepts/`), operations (`runbooks/`) and traps (`gotchas/`). Its rules are in `vlm-knowledge/CLAUDE.md`.

- Before a non-trivial design change, read `vlm-knowledge/index.md` and the pages it points to. If an accepted decision covers the area, follow it, or say explicitly that the change supersedes it.
- After merging work that changes behaviour, operations or a decision, update the vault with `/kb-ingest`; record decisions taken in conversation with `/kb-decision`; fix drift with `/kb-lint` (`pnpm kb:check` lists stale pages, broken links and orphans).
- This file keeps the short rules; the vault keeps the reasoning and history behind them.

## Architecture

### Routing & middleware
- App Router with route groups under `app/(public)`: `(auth)` (login/signup), and nested `(protected)` (profile, admin, soci, documents). Public-facing page segments are Italian (`/atterraggi`, `/decolli`, `/area-volo`, `/meteo`).
- **Next.js 16 renames middleware to `proxy.ts`** (repo root). `proxy()` runs auth gating: redirects unauthenticated users away from `protectedRoutes`/`adminRoutes`, redirects logged-in users away from auth routes, and applies CORS to `/api/*`. API routes always skip middleware auth and enforce auth themselves.

### Auth (better-auth)
- Configured in `auth.ts`: Prisma adapter, email/password + `bearer` plugin. Password verify supports **both** legacy bcrypt hashes and better-auth hashes. A `before` hook blocks sign-in for soft-deleted users (`deletedAt`). `additionalFields` adds `firstName`, `lastName`, `role`.
- **Signup is two steps, and both are enforced.** `requireEmailVerification` is on: signing up creates no session, and signing in unverified is refused and re-sends the link (`emailVerification` in `auth.ts`, email in `emails/template/verify-email.tsx`). The link lands on `/verify-email`, which forwards the now logged-in user to the profile form. Accounts from before this change were left unverified on purpose, so they verify at their next login (a password reset also counts as verification). Then the profile must be complete: `helpers/onboarding.ts` derives `unverified | incomplete | complete` from the required fields of `UserFormSchema`. Pages that need a complete profile go under `app/(public)/(protected)/(onboarded)`; other pages call `requireOnboardedUser()`, and API routes/actions call `assertOnboarded()` / `getOnboardingStatus()` (`lib/onboarding.ts`), which return 403 `EMAIL_NOT_VERIFIED` / `PROFILE_INCOMPLETE`. Checkout, XC enrollment and event signup are gated this way.
- Server: `getSessionUser()` from `lib/session.ts` (wrapped in React `cache`). Client: `authClient` from `lib/auth-client.ts`. Roles enum is `USER | ADMIN | MEMBER`; "is this user a current member" logic lives in `helpers/isSocio.ts`: holds a membership valid today (`isMembershipValid` in `lib/membership-year.ts`). Admins are not members by role.

### Data layer
- **`prisma/schema.prisma`** uses the new `prisma-client` generator with `output = ./generated`. Import the client/enums from `@/prisma/generated/...` (e.g. `@/prisma/generated/enums`), **not** `@prisma/client`. Connection uses the `PrismaPg` (pg) adapter — see `lib/prisma.ts`. Soft deletes via `deletedAt`.
- **`actions/`** — server-side data functions: query Prisma, then parse/shape with Zod schemas from `@/schemas`. **`store/`** — lower-level Prisma query helpers (e.g. XC edition/enrollment lookups). Components and routes call these rather than touching Prisma inline.

### API routes & OpenAPI
- Routes in `app/api/**/route.ts` follow a consistent shape: get session via `auth.api.getSession({ headers })`, return `APIErrorResponse(Boom.unauthorized())` when missing, validate params/body with Zod, return `Response.json(...)`. All errors funnel through `helpers/APIErrorResponse.ts` (uses `@hapi/boom`, logs via pino with a request id).
- Each route carries a JSDoc block (`@openapi`, `@auth`, `@response Schema`, `@pathParams`) that `pnpm openapi` reads to emit `public/openapi.json`; `gen:api-client` turns that into `types/api-client.d.ts`. Scalar docs render at `/api-docs`.
- Frontend consumes the API through the typed `openapi-fetch` client in `lib/api-client.ts` and the `openapi-react-query` hook in `hooks/use-query-api.ts`.

### XC Montegrappa (largest feature)
Cross-country competition domain spanning `app/api/xc/*`, `actions/xc/*`, `components/xc/*`, `store/xc.ts`, and `schemas/xc.ts`. Concepts: **editions** (yearly, `XcEdition`), **tasks** (`.tsk`/`.xctsk` route files, categories BASIC/INTERMEDIATE/ADVANCED), **enrollments**, **track submissions** (IGC files, validated → leaderboards/progress). Supporting libs: `lib/igc-parser.ts`, `lib/tsk-parser.ts`, `lib/track-validator.ts`, `lib/xc-task.ts` (task↔QR-code URL mapping — note the per-category vs. global task numbering re-basing).

### News
- Italian only, stored in the `News` table and written by admins in-app at `/news/new` and `/news/<slug>/edit` (no separate CMS login). The body is edited with **BlockNote** (`components/RichTextEditor.tsx`, client-only via `next/dynamic`, shared with events, which store only the HTML: `upsertEvent` sanitises it with `lib/editor-html.ts`); its block JSON in `content` is the source of truth, and `contentHtml` is rendered and **sanitised** on save by `lib/news-render.ts`, then served as-is. Keep the editor and the server renderer on the same schema (`lib/news-schema.ts`).
- `@blocknote/server-util` must stay in `serverExternalPackages` (`next.config.ts`): Next can't bundle it for the server.
- The slug is fixed at creation (`store/news.ts#uniqueNewsSlug`), so edits never break shared links. A news is public when not a draft, not deleted, and `publishedAt` has come; admins see the rest flagged.
- Images (cover and inline) go through `POST /api/news/images` to the public assets bucket under `news/images/`, via `lib/public-images.ts` (shared with event covers).
- Publishing can post the news to the Telegram group's news topic (`announceNews` in `lib/telegram.ts`, `TELEGRAM_NEWS_TOPIC_ID`; events use their own topic). It runs in `after()` when the admin turns the switch on (on by default for new news and events, off on edits, where it posts again): `upsertNews` claims `announcedAt` atomically against the value it read, so two quick saves can't both post, posts only when the news is public now (future-dated news are skipped, not scheduled), and puts the previous value back if Telegram fails.
- Static legal pages are separate: Markdoc files in `content/pages/`, read by `lib/pages.ts`.

### Photo gallery
- `/foto`: albums with photos and videos, managed by admins in-app. Files live under `gallery/` in the public assets bucket, served as they are; delete them (`deleteGalleryFiles`) before their rows.
- A video is a `Photo` row with `videoUrl`; `url` and `thumbUrl` are its still image. The admin's browser converts it (`lib/gallery-video.ts`, mediabunny, loaded on demand) to a new H.264 MP4 without metadata, since phones and drones write GPS positions, then PUTs it straight to S3 with a signed link. The bucket's CORS must allow that (README).

### Events calendar
- `/events` shows the card list by default and a calendar (month, year and a year-long agenda list; no week or day views) with `?view=calendar&mode=month|year|agenda&date=yyyy-mm` (`lib/events-view.ts`). The calendar is **FullCalendar v7** installed through its shadcn registry: `components/event-calendar*.tsx` and `components/ui/event-calendar-views.tsx` are vendored copies we own, wrapped by `components/events/EventsCalendarView.tsx` and loaded client-only.
- `lib/event-calendar.ts` is the single source for calendar entries, `.ics` output and the Google/Outlook links, so they all agree. Event dates are UTC midnight of the day; `startTime`/`endTime` are Italian local time and only used when they parse as `HH:mm` (otherwise all-day). `optionalDate` is either a second day or a backup day and nothing says which, so it is never merged into a multi-day entry: the calendar shows it as a separate dashed entry, exports mention it in the description.
- Public iCalendar routes: `GET /api/events/{id}/ics` (one event) and `GET /api/events/calendar.ics` (subscribable feed, ETag from the body). UIDs are fixed (`event-<id>@vololiberomontegrappa.it`) so re-imports update instead of duplicating.

### i18n
- `next-intl` with locales `it` (default) and `en`. Locale is stored in the **`NEXT_LOCALE` cookie**, not in the URL path (`i18n/locale.ts` + `i18n/request.ts`). UI strings live in `messages/{locale}.json`.

### Storage, payments, observability
- Object storage: AWS **S3** (`lib/s3.ts`, presigned upload URLs, XC bucket) and Cloudflare **R2** (`lib/r2.ts`). Both lazily construct their client and throw if credentials are absent.
- **Stripe** checkout + webhooks under `app/api/stripe/*`; drives the `UserMembership`/`Payment`/`Coupon` models. A membership is defined by its year and `type` (`CLUB`; `FLYCARD` only on 2025 rows) and links to the payment that bought it (`user_membership.payment_id`, null on 2025 Flycard rows, which share the club row's payment); there is no `membership` table. The year on sale is the `MEMBERSHIP_YEAR_ON_SALE` env var, read by `membershipYearOnSale()` (`lib/membership-sale.ts`, server-only: client components get the year as a prop), and `MEMBERSHIP_SALES_OPEN=false` closes sales (`membershipSalesOpen()`: checkout refuses with 403 `SALES_CLOSED`, `/membership` shows a closed notice; fulfilment of paid sessions and admin payments are unaffected); one Stripe product and price serve every year: checkout charges the active price with lookup key `vlm_membership` (`findMembershipPrice` in `lib/stripe.ts`) and names the year itself, so the same code works in test and live mode; payments carry the membership year they are for (`payment.year`), which the admin dashboard groups by; the amount shown on `/membership` (`membershipPriceForDisplay()`, cached 5 minutes) and charged for admin payments also comes from that price. Memberships are granted only by `grantMembership` (`lib/membership-grant.ts`): Stripe through the idempotent `fulfillCheckout` (`lib/stripe-fulfilment.ts`, called by the webhook and the success page), admins through `addPayment`.
- **Preview environment**: `preview.vololiberomontegrappa.it`, deployed by pushing to the `preview` branch (`build-image.yml` builds it on GitHub Actions; any branch but `main` targets preview). Own database (Neon, empty: never copy production data there), Stripe test mode, `VLM_ENV=preview`. Never enable Dokploy's native Preview Deployments: they build on the server. See the README.
- Observability: pino logger (`lib/logger.ts`, JSON to stdout plus an OpenTelemetry bridge to PostHog Logs when `OTEL_EXPORTER_ENABLED=true`), OpenTelemetry (`instrumentation.ts`). There are no Prometheus metrics: `/api/metrics` was removed with the Grafana/Loki/Prometheus stack, and the logs carry the same information.

### Link previews
Every public page sets its own title, description and og:image through `pageMetadata()` (`lib/page-metadata.ts`), with the texts under `Metadata` in `messages/*.json`. The image is a 1200×630 JPEG copy of the page's banner (`config/og-images.ts`; WhatsApp does not reliably show the WebP banners): a new page with a banner gets an entry there, then `pnpm og:images` and commit the JPEG. News, events and albums share their own cover and fall back to their section's banner.

### UI
shadcn components in `components/ui` (style `radix-nova`, base color neutral, lucide icons); `components/extendui` holds customized variants. Tailwind v4 via PostCSS (`app/globals.css`). Forms use react-hook-form + Zod resolvers; tables/queries use TanStack Table/Query; charts use Recharts; maps use Leaflet/react-leaflet; rich text (news and events) uses BlockNote.
