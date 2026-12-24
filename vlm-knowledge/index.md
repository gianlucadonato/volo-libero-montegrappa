---
type: index
summary: Catalog of every page, one line each. Read this first.
updated: 2026-12-24
---

# Index

Start with [[overview]]. Tables: [[decisions.base]], [[knowledge.base]]. History: [[log]].

## Systems

- [[api-and-client]]: Route handlers with a fixed shape and JSDoc annotations that generate OpenAPI and a typed openapi-fetch client.
- [[auth-and-onboarding]]: better-auth sign-in (password, Google), email verification and the complete-profile gate in front of paid features.
- [[ci-and-dependencies]]: GitHub Actions CI, husky gates, Renovate with release-age delay and automerge of non-major updates.
- [[data-layer]]: PostgreSQL via Prisma 7 (generated client, pg adapter); actions/ and store/ wrap queries; soft deletes; expand/contract migrations.
- [[deploy-and-environments]]: Docker images built on GitHub Actions, pulled by Dokploy; production and a preview environment; prod DB only through an SSH tunnel.
- [[events]]: Club events with covers, sign-up, a FullCalendar calendar view, add-to-calendar links and a subscribable iCalendar feed.
- [[flying-sites-and-live-map]]: Public pages for take-offs, landings, directions and the flying area, plus a live map of pilots over Monte Grappa from the OGN feed.
- [[i18n]]: next-intl with Italian default and English/German UI; locale in a cookie, not the URL; news and legal pages Italian only.
- [[memberships-and-payments]]: Yearly club membership sold through Stripe Checkout or recorded by admins; one grant path, idempotent fulfilment, Flycard coupons.
- [[news]]: Admin-written Italian news stored in the database, edited with BlockNote, rendered and sanitised on save, optionally announced on Telegram.
- [[observability]]: pino logs to stdout and PostHog Logs via OpenTelemetry, PostHog analytics and source-mapped errors; no Prometheus/Grafana.
- [[weather-and-elmeteo]]: Meteo pages: ElMeteo hourly take-off forecasts scraped behind a login, forecast map images cached on a volume.
- [[xc-montegrappa]]: The club's cross-country certificate: yearly editions, tasks from .tsk files, enrollments, IGC uploads validated into leaderboards.

## Concepts

- [[current-member]]: A 'socio': someone holding a membership valid today. Not a role; admins are not members by role.
- [[expand-contract-migrations]]: Breaking schema changes ship as two PRs: expand (add, write both, read new) then contract (drop the old).
- [[flycard-coupon]]: Discount code for the Flycard pass, loaded yearly and handed to new members only while that year's codes are valid.
- [[membership-year]]: The year a membership or payment is FOR; the year on sale is an env var, never a date cutoff.
- [[onboarding-status]]: unverified | incomplete | complete: derived from email verification and the required profile fields.
- [[xc-edition-and-tasks]]: Editions (one per XC season), tasks shared across editions, categories, and per-category vs global task numbering.
- [[xc-season]]: XC Montegrappa season: 1 Oct – 30 Sep, named after the year it ends in, turns over automatically.

## Runbooks

- [[deploy-and-rollback]]: Merge to main deploys production; migrations are applied by hand; roll back by pinning the sha tag.
- [[deploy-to-preview]]: Push a branch to `preview` to deploy it on the preview environment; migrate with pnpm preview db:deploy.
- [[new-xc-season]]: Yearly, on 30 Sep / 1 Oct: create the new XC edition with newXcEdition.ts against production.
- [[open-membership-year]]: Yearly: prepare coupons and copy, then set MEMBERSHIP_YEAR_ON_SALE and redeploy when registrations open.
- [[run-scripts-against-production]]: pnpm prod <script> runs any package script against the private prod database through a temporary SSH tunnel.

## Gotchas

- [[browser-translation-crashes-react]]: Chrome's page translation swaps text nodes and makes React throw NotFoundError; guarded, not blocked, in lib/browser-guards.ts.
- [[dates-at-utc-midnight]]: Day-only dates are stored at UTC midnight; parsing dd/mm/yyyy with new Date or comparing as timestamps gives wrong days.
- [[dokploy-schedule-defaults-to-utc]]: A Dokploy schedule without a timezone runs in UTC, an hour off from Italy for half the year.
- [[dokploy-silent-deploy]]: A Dokploy deploy that stops at 'Pulling image completed' is a failing service update; look at docker service ps, not the UI.
- [[elmeteo-blackhole-bot-trap]]: elmeteo.it bans any IP that follows its hidden blackhole link; never crawl links from its HTML.
- [[elmeteo-cache-volume-permissions]]: The ElMeteo cache volume must be owned by uid 1001 or caching fails silently.
- [[lexical-editor-hydration-mismatch]]: The Lexical event editor throws a hydration mismatch when server-rendered with content; it is loaded client-only with next/dynamic.
- [[membership-data-traps]]: Historical membership/payment data quirks that break naive counts: per-product rows, the old MEMBER role, unreliable payment.product.
- [[neon-pooler-breaks-migrations]]: The preview database must use Neon's direct URL; Prisma migrations fail through the -pooler host.
- [[prisma-type-change-drops-column]]: Prisma generates DROP + ADD for a column type change, losing the data; hand-edit the migration to ALTER ... USING.
- [[server-action-ids-change-per-build]]: Server action ids depend on a build-time key; without a fixed NEXT_SERVER_ACTIONS_ENCRYPTION_KEY every deploy breaks saving in tabs already open.
- [[xc-task-points-are-shared]]: xc_task rows are shared by every edition: editing points rewrites past leaderboards.

## Decisions (newest first)

- [[2026-12-24-live-map-shows-callsigns-not-names]]: The public /live map never shows pilots' real names, members included; it labels everyone by OGN callsign or FLARM hex, as EasyXCScore's public maps do.
- [[2026-12-24-signup-reveals-existing-email]]: Signing up with an email that already has an account is refused with 422 USER_ALREADY_EXISTS instead of better-auth's silent fake success; the form says so and offers to log in, accepting that it reveals which emails are registered.
- [[2026-12-23-membership-qr-verified-per-card-year]]: Each membership card's QR carries its year (/verify/<id>?year=YYYY) and the verify page reports on that card (active, expired or inactive); QR codes without a year keep reporting the current card.
- [[2026-12-23-membership-page-open-gate-at-purchase]]: /membership is readable by everyone; only the purchase button asks for a verified email and a complete profile, and the missing steps come back to /membership?checkout=1, which starts Stripe Checkout by itself.
- [[2026-12-23-new-accounts-complete-profile-logins-gated-when-needed]]: A new account always goes verify email → profile form → where the user was headed (default /profile); an existing account that logs in is asked for a missing profile only by the pages and actions that need it.
- [[2026-12-22-event-location-from-place-search]]: The event form has one location field with Photon place suggestions (admin-only route); the directions link is derived from the picked place's coordinates, or a Maps search for typed text, instead of being pasted by hand.
- [[2026-12-15-remove-dark-mode]]: The site is light-only; the theme setting, next-themes and the .dark palette were removed, while the dark custom variant stays so vendored dark: classes are inert.
- [[2026-12-15-language-banner-from-accept-language]]: Visitors who never chose a language and whose browser prefers a non-Italian one get a banner offering to switch, based on Accept-Language; the choice is stored in NEXT_LOCALE for a year.
- [[2026-12-15-flycard-coupons-linked-to-memberships]]: Each Flycard coupon links to the membership it came with (coupon.membership_id) and is handed out only while still valid; otherwise the grant records why (too_late or pending).
- [[2026-12-14-soft-delete-and-restore-users]]: Admins delete users from the users table; a user with any record is soft-deleted (deletedAt, sessions ended) and can be restored, only a user with no records is removed for good.
- [[2026-12-14-retire-member-role-and-lowercase-emails]]: Membership is not a role; the MEMBER role and users.is_admin were removed (roles are USER | ADMIN), and emails are enforced lowercase by a CHECK constraint.
- [[2026-12-14-restrict-user-deletes-on-financial-records]]: Deleting a user is refused (ON DELETE RESTRICT) while they own payments, memberships or coupons; the admin who recorded a payment stays SET NULL.
- [[2026-12-14-renovate-automerge-non-major]]: Renovate automerges every non-major update through GitHub auto-merge once required checks pass; majors, Prisma and Tailwind stay manual, and PRs open only after minimumReleaseAge.
- [[2026-12-14-remove-public-user-listing-api]]: GET /api/users was removed because it exposed every account's personal data to any logged-in user; user listings exist only server-side for admins.
- [[2026-12-14-photon-address-autocomplete]]: Profile address autocomplete uses Photon (OpenStreetMap, free, no key) behind an authenticated API route, with PHOTON_URL to switch instance and a plain-input fallback.
- [[2026-12-14-openapi-typescript-via-pnpm-dlx]]: openapi-typescript runs through pnpm dlx with its own pinned TypeScript 5 (the project is on TypeScript 7), and generated API files are formatted with Biome.
- [[2026-12-14-local-postgres-pinned-to-production-major]]: The local Postgres container stays on the production major (18), with a Renovate allowedVersions hold lifted only together with the production upgrade.
- [[2026-12-14-google-sign-in]]: Users can sign in/up with Google and link it from settings; Google is enabled only when both credentials are set, and implicit linking by email also joins unverified local accounts.
- [[2026-12-14-events-calendar-and-ics-feed]]: /events gets a FullCalendar v7 calendar (vendored via its shadcn registry, month/year/agenda only) plus per-event .ics, add-to-calendar links and a subscribable feed, all built from one helper.
- [[2026-12-14-drop-dead-payment-columns]]: Unused payment/membership columns were dropped and payment_method became a Postgres enum (card | cash | bank_transfer) converted in place; status was dropped rather than turned into an enum.
- [[2026-12-14-date-columns-for-profile-dates]]: Profile dates are stored as Postgres date columns (UTC midnight); forms, onboarding and the API keep dd/mm/yyyy strings, converted at the edges and never through a Date.
- [[2026-12-13-memberships-by-year-and-type]]: A membership is a user_membership row identified by (user, year, type CLUB|FLYCARD) and linked to the payment that bought it; the membership catalog table is gone.
- [[2026-12-11-weekly-ghcr-image-cleanup]]: A weekly workflow prunes GHCR, keeping latest, preview and the 10 newest sha-tagged images as rollback targets, using a manifest-aware cleanup action.
- [[2026-12-11-turbopack-builds-without-layer-cache]]: Production images build with Turbopack, without the GitHub Actions layer cache, and with server minification off so logged error names stay readable.
- [[2026-12-11-stripe-hosted-checkout-redirect]]: The membership payment button follows the hosted Stripe Checkout URL returned by the server; no Stripe.js and no publishable key in the browser.
- [[2026-12-11-preview-environment-from-a-branch]]: A persistent preview environment is deployed by pushing to the preview branch, from an image built on GitHub Actions, with its own empty database and Stripe test mode; Dokploy's native previews are never used.
- [[2026-12-11-one-stripe-price-by-lookup-key]]: One Stripe product and price serve every membership year, found by the lookup key vlm_membership; the amount shown and charged comes from that price.
- [[2026-12-11-named-database-targets-for-db-sync]]: Scripts pick databases by name (production, preview, local) mapped to fixed env vars, with guards that never write to production and never copy production into preview.
- [[2026-12-11-membership-year-on-sale-env-var]]: The year on sale comes from the MEMBERSHIP_YEAR_ON_SALE env var; membership validity depends only on the membership's own dates, and stats group by payment.year instead of a 15 December cutoff.
- [[2026-12-11-membership-sales-open-switch]]: MEMBERSHIP_SALES_OPEN=false closes membership sales between seasons (checkout 403 SALES_CLOSED) without affecting fulfilment of paid sessions or admin payments.
- [[2026-12-11-logs-in-posthog-replace-metrics]]: Structured pino logs shipped to PostHog are the only server telemetry; errors, 4xx refusals and key user actions are logged, and the unused Prometheus metrics were removed.
- [[2026-12-11-idempotent-membership-fulfilment]]: grantMembership is the only way to grant a membership; Stripe fulfilment is idempotent per Checkout Session, transactional, and also run by the success page.
- [[2026-12-11-expand-contract-migrations]]: Schema changes that the running version would trip on ship as an expand PR and a contract PR, with an explicit deploy/migrate order in each PR.
- [[2026-12-11-client-resilience-translation-and-version-skew]]: Browser translation stays allowed (DOM guards absorb React's removeChild errors), deploymentId is the commit SHA for version-skew protection, and posthog-js is off on the dev server.
- [[2026-11-10-email-send-failures-logged-not-thrown]]: sendMail checks Resend's returned error and logs it, but never throws, so callers such as the Stripe webhook are not failed or retried by an email problem.
- [[2026-11-09-upload-source-maps-to-posthog]]: Production builds upload source maps to PostHog error tracking and delete them from the build, so stack traces are readable but maps are never served; failures never block a deploy.
- [[2026-11-09-skip-next-typecheck-in-docker-build]]: The Docker image build sets SKIP_NEXT_TYPECHECK=1 so Next skips its own type check, which OOM-killed the runner; PR CI still type-checks everything.
- [[2026-11-09-require-email-verification-and-complete-profile]]: Signup requires email verification and then a complete profile; checkout, XC enrollment and event signup refuse users who are unverified or incomplete; legacy accounts verify at next login.
- [[2026-11-09-renovate-update-policy]] **(superseded)**: Renovate opens minor/patch PRs as soon as they clear a 3-day release age (strict), schedules majors weekly, and automerged only non-major dev dependencies; Prisma and Tailwind are never automerged.
- [[2026-11-09-remove-grafana-loki-prometheus]]: The self-hosted Grafana/Loki/Prometheus stack was deleted; PostHog (logs, traces, errors) is the only observability backend.
- [[2026-11-09-hold-blocknote-below-0-57]]: BlockNote is held below 0.57 because its server editor leaks window/document onto globalThis and breaks server code; its Yjs peers are declared as direct dependencies.
- [[2026-11-08-production-database-through-ssh-tunnel]]: The production database has no public port; scripts reach it through an SSH tunnel to a throwaway socat container, wrapped by pnpm prod <script>.
- [[2026-10-30-xc-season-october-to-september]]: XC Montegrappa seasons run 1 October – 30 September, named after the year they end in, computed by lib/xc-season.ts and independent of the membership year.
- [[2026-10-30-ci-checks-on-pull-requests]]: Because merging to main deploys to production, every PR runs lint, typecheck, tests and a production next build in CI before it can merge.
- [[2026-10-16-deploy-by-webhook-with-health-check-rollback]]: After pushing the image, CI calls Dokploy's deploy webhook; only one image build runs at a time and newer pushes cancel older ones; a failing health check rolls back.
- [[2026-10-02-live-map-proxies-easyxcscore]]: The /live map proxies EasyXCScore's public OGN endpoints and keeps no tracking state; it opens on all traffic, with members as an opt-in filter.
- [[2026-09-30-news-in-the-database-with-blocknote]]: News moved from Keystatic files to a News table written in-app by admins with BlockNote; block JSON is the source of truth and sanitised HTML is rendered on save.
- [[2026-09-30-announce-events-and-news-on-telegram]]: New events and published news are posted to topics of the club's Telegram group with grammY's Api client in after(), never throwing, with no bot process; news post at most once.
- [[2026-09-29-event-covers-in-the-public-bucket]]: Event covers (and later news images) are re-encoded with sharp and uploaded to the public S3 bucket by an admin API route, instead of stored as base64 in the database.
- [[2026-09-24-elmeteo-forecast-scrape-on-a-schedule]]: The ElMeteo forecast-table scrape runs on a Dokploy schedule just after the source's fixed publish times, not on the webcam uploader's ping.
- [[2026-09-23-membership-season-starts-15-december]] **(superseded)**: The admin dashboard grouped memberships and payments into a club season starting 15 December, derived from payment history.
- [[2026-09-23-membership-read-from-rows-not-role]]: "Is this user a member" is answered only from user_membership rows with a year; the MEMBER role is no longer written or read, and admins are not members by role.
- [[2026-09-11-logs-and-traces-to-posthog-over-otlp]]: Server logs and traces go to PostHog over OTLP, opt-in via OTEL_EXPORTER_ENABLED, with pino bridged explicitly rather than auto-instrumented.
- [[2026-09-10-static-legal-pages-as-markdoc-files]]: Static and legal pages are plain Markdoc files under content/pages read from disk, not MDX, Contentlayer or a CMS.
- [[2026-09-10-standalone-docker-image]]: The Docker image uses Next's standalone output from a multi-stage Dockerfile instead of railpack, and PR CI runs the same production next build.
- [[2026-09-10-public-assets-on-s3-private-uploads-on-r2]]: Heavy public assets (XC task files, media, covers) live on a public S3 bucket; private uploads such as IGC tracks stay on R2.
- [[2026-09-10-build-images-on-github-actions]]: The production image is built on GitHub Actions and pushed to GHCR; the Dokploy server only pulls it, never runs next build.
