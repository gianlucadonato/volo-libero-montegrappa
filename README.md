# Volo Libero Montegrappa

Website and member platform of **ASD Volo Libero Montegrappa**, the paragliding
and hang gliding club of Borso del Grappa.

- **Public site** (Italian, with an English UI): flying sites, take-offs and
  landings, weather and ElMeteo forecasts, news, events.
- **Member area**: account registration, yearly club membership paid with
  Stripe (or recorded by an admin), membership card with QR verification,
  event registration.
- **XC Montegrappa**: the club's cross-country certificate. Pilots enroll each
  season, fly predefined tasks and upload IGC tracks, which are validated into
  per-category leaderboards.

> [!IMPORTANT]
> Some things are not automatic and must be done by hand **every year**: see
> [Yearly checklist](#yearly-checklist).

## Stack

Next.js 16 (App Router) · React 19 · TypeScript · Prisma 7 on PostgreSQL ·
better-auth · Tailwind v4 + shadcn/ui · next-intl · Stripe · BlockNote (news
editor) · Vitest · Biome.

Infrastructure: AWS S3 and Cloudflare R2 for files, Resend for email, PostHog
for analytics and logs, a Telegram bot for announcements. Production runs as a
Docker image on a Dokploy server.

## Getting started

Requirements: **Node 24** (the version pinned in the `Dockerfile`), **pnpm**
(version pinned in `package.json#packageManager`), Docker for the local
database.

```bash
pnpm install

# Local PostgreSQL 18 on port 5433 (user/password postgres, db vlm-db)
docker compose -f docker/docker-compose.postgres.yml up -d

# Create .env (see "Environment variables" below), then:
pnpm db:deploy        # apply migrations
pnpm db:generate      # generate the Prisma client
pnpm db:seed:xc-tasks # optional: seed the XC tasks

pnpm dev              # http://localhost:3000
```

### Environment variables

All variables are declared and validated in [`env.ts`](env.ts). Import `env`
from `@/env` in code, never `process.env`. There is no `.env.example`: copy
`env.ts`'s list. The required ones are:

| Variable | Purpose |
| --- | --- |
| `VLM_ENV` | App environment (`development` / `preview` / `production`). Use this, not `NODE_ENV` |
| `DATABASE_URL` | PostgreSQL connection string |
| `BETTER_AUTH_SECRET`, `BETTER_AUTH_URL` | Auth |
| `PHOTON_URL` | Optional. [Photon](https://github.com/komoot/photon) instance for the address autocomplete in the profile form (`lib/address-search.ts`); defaults to komoot's free public one, `https://photon.komoot.io` |
| `RESEND_API_KEY`, `EMAIL_FROM` | Transactional email |
| `STRIPE_API_KEY`, `STRIPE_API_SECRET`, `STRIPE_WEBHOOK_SECRET` | Membership payments |
| `MEMBERSHIP_YEAR_ON_SALE` | The membership year on sale, e.g. `2027`; changed by hand when registrations open (see the yearly checklist) |
| `MEMBERSHIP_SALES_OPEN` | `false` closes membership sales (checkout and the purchase block on `/membership`), e.g. while the next year is being prepared. Optional, open by default. Paid sessions are still fulfilled and admins can still record payments |
| `ELMETEO_API_TOKEN` | ElMeteo uploader / cleanup endpoint |
| `NEXT_PUBLIC_APP_URL` | Public base URL (also used by Stripe redirects) |

Optional groups, each disabling its feature when missing: `AWS_*` (S3: XC
public assets, ElMeteo maps, news and event images, photo gallery), `R2_*` (Cloudflare R2: IGC
tracks), `ELMETEO_*` (forecast scraper, see
[`docs/elmeteo-scraper.md`](docs/elmeteo-scraper.md)), `TELEGRAM_*` (event and
news announcements), `OTEL_EXPORTER_ENABLED` / `LOG_*` (logs to PostHog),
`NEXT_PUBLIC_POSTHOG_*` (analytics), `GOOGLE_CLIENT_*` (sign in with
Google, see below).

Gallery videos go from the admin's browser straight to the public S3 bucket, so
the bucket's CORS configuration (AWS console, Permissions tab) needs this rule,
next to the one for reading:

```json
{
	"AllowedMethods": ["PUT"],
	"AllowedOrigins": [
		"https://www.vololiberomontegrappa.it",
		"https://preview.vololiberomontegrappa.it",
		"http://localhost:3000"
	],
	"AllowedHeaders": ["content-type", "cache-control"]
}
```

### Sign in with Google

The "Continue with Google" button on the login and signup pages, and Settings →
Connected accounts, show up only when `GOOGLE_CLIENT_ID` and
`GOOGLE_CLIENT_SECRET` are both set (`lib/social-providers.ts`). A new account
gets its name from Google and skips the verification email (Google verifies
the address), then fills in the profile form like any other. An existing
account with the same email is joined automatically, even if its email was
never verified (it becomes verified, since Google vouches for the address).

Create an OAuth client of type *Web application* in Google Cloud Console, with
the authorized redirect URI `<BETTER_AUTH_URL>/api/auth/callback/google` for
each environment (production, preview, `http://localhost:3000`).

## Commands

```bash
pnpm dev               # dev server (webpack); pnpm dev:turbo for turbopack
pnpm build             # production build
pnpm typecheck         # tsc --noEmit
pnpm lint              # biome check .   (pnpm lint:fix to apply fixes)
pnpm test              # vitest run
pnpm exec vitest run tests/lib/xc-season.test.ts   # a single file

pnpm db:migrate <name> # create a migration (prisma migrate dev)
pnpm db:deploy         # apply migrations
pnpm db:studio         # Prisma Studio, handy for editing rows by hand
pnpm db:execute <file.sql>   # run a SQL file (reports success, does not print rows)
pnpm db:sync           # copy production into your local database (see below)

pnpm gen:api-client    # regenerate public/openapi.json and types/api-client.d.ts
pnpm tsx scripts/<file>.ts   # run a one-off script with .env loaded
pnpm prod <script> [args]    # run any of the above against production (see below)
pnpm preview <script> [args] # the same against the preview environment
```

Git hooks (Husky): **pre-commit** runs Biome on staged files, **pre-push** runs
`typecheck` and `test`. CI runs lint, typecheck and tests on every pull request.

## Project layout

```
app/                 routes (App Router)
  (public)/          public pages; (auth) login/signup; (protected) member and admin area
  api/               REST API, documented via JSDoc → OpenAPI (rendered at /api-docs)
actions/             server-side data functions (Prisma + Zod)
store/               low-level Prisma query helpers
components/          React components (components/ui = shadcn, don't lint)
lib/                 integrations and domain logic (auth, stripe, s3, r2, igc/tsk parsers, seasons…)
schemas/             Zod schemas
messages/{it,en}.json  UI strings
content/pages/       static legal pages (Markdoc)
prisma/              schema, migrations, generated client (import from @/prisma/generated)
scripts/             one-off and yearly maintenance scripts
config/constants.ts  public asset URLs and other constants
proxy.ts             Next 16 middleware: auth gating and CORS
```

[`CLAUDE.md`](CLAUDE.md) has a more detailed architecture tour (auth, data
layer, news, XC, i18n, observability) and the code conventions. Read it
before making non-trivial changes.

Conventions in short: Biome with tabs and double quotes; **English everywhere
in the repo** (code, comments, commits, docs). The only Italian is user-facing
content (`messages/it.json`, `content/pages/`, Italian route segments).

## Deployment

1. Merge to `main`.
2. GitHub Actions (`.github/workflows/build-image.yml`) builds the Docker image
   and pushes it to `ghcr.io/gianlucadonato/volo-libero-montegrappa` with tags
   `latest` and `sha-<commit>`. It then calls the Dokploy webhook.
3. Dokploy pulls `latest` and restarts the service. **The image is never built
   on the server**: that once took production down.

**Migrations are not applied automatically.** When a release contains a new
migration, run `pnpm prod db:deploy` before or right after the deploy.

**Rollback**: point the Dokploy service at the `sha-<commit>` tag of the last
good build instead of `latest`.

### Running scripts against production

The production database is not exposed to the internet: it is reachable only
inside the Dokploy network. `pnpm prod <script> [args]` runs any package script
against it from your machine through an SSH tunnel (`scripts/tunnel.ts`): a
throwaway socat container on the server's `dokploy-network`, published on the
server's localhost only, plus an SSH port forward. The tunnel is closed when the
script ends, fails or is stopped with Ctrl+C.

```bash
pnpm prod tsx scripts/newXcEdition.ts
pnpm prod db:deploy
pnpm prod db:studio                 # browse/edit production rows; Ctrl+C closes the tunnel
pnpm prod db:execute coupons.sql
```

It asks for confirmation first (`--yes` skips it). It refuses `dev`, `build`,
`start`, `db:sync` and `db:migrate`, since `prisma migrate dev` can offer to
reset the database. The script gets `DATABASE_URL` pointed at the tunnel; your
local `DATABASE_URL` is untouched.

Setup, once:
- key-based SSH access as `root` to the Dokploy server (`ssh root@168.119.245.243`
  must work without a password prompt);
- in `.env`, the production URL in `ssh:` form. `<db-host>` is the
  **Internal Host** on the database's page in Dokploy:

  ```bash
  PRODUCTION_DATABASE_URL="postgresql://postgres:<pwd>@ssh:root@168.119.245.243/<db-host>:5432/vlm-db"
  ```

  and `PREVIEW_DATABASE_URL` for `pnpm preview` (a plain Neon URL, no tunnel).

`pnpm db:sync` copies one of these databases into another. Each is picked by
name and read from its `.env` variable (`scripts/databases.ts`):
`production` → `PRODUCTION_DATABASE_URL`, `preview` → `PREVIEW_DATABASE_URL`,
`local` → `LOCAL_DATABASE_URL`. By default it copies production into local;
a repeated flag overrides the default:

```bash
pnpm db:sync                                         # production → local
pnpm db:sync --db-sync-from=preview                  # preview → local
pnpm db:sync --db-sync-from=local --db-sync-to=preview
```

Production is never a target, and production is never copied to preview.

### Server actions key

The GitHub secret `NEXT_SERVER_ACTIONS_ENCRYPTION_KEY` (32 random bytes, base64:
`openssl rand -base64 32`) is used when the image is built, for production and
preview. It keeps server action ids the same from one build to the next, so a
page opened before a deploy can still save. Changing it only means that pages
open at the next deploy have to be reloaded.

### Preview environment

A second, persistent copy of the app runs at
<https://preview.vololiberomontegrappa.it> for testing, in the `preview`
environment of the Dokploy project. It runs Stripe in **test mode** and
`VLM_ENV=preview`, so every email goes to the developer's address and Telegram
announcements are off (no `TELEGRAM_*` variables).

Its database is the `preview` branch of a Neon project in Frankfurt: empty,
never a copy of production, since Neon is a third party and member data must
not go there. Use the direct connection string, not the `-pooler` one: Prisma
migrations do not work through the pooler.

To deploy a branch there, push it to `preview`:

```bash
git push --force origin my-branch:preview
```

`build-image.yml` builds it on GitHub Actions with the preview URL baked in,
pushes the `preview` and `preview-sha-<commit>` tags, and calls the preview
app's Dokploy webhook. You can also run the workflow by hand from any branch
(Actions → Build and push image → Run workflow): every branch except `main`
deploys to preview. Dokploy's own "Preview Deployments" feature stays off: it
builds on the server.

Migrations are not applied automatically there either. Run
`pnpm preview db:deploy` (reads `PREVIEW_DATABASE_URL` from `.env`) after
deploying a branch with a new migration. Stripe test cards: `4242 4242 4242 4242`, any future date and CVC.

GitHub settings it needs: variable `PREVIEW_APP_URL`, secret
`DOKPLOY_PREVIEW_WEBHOOK_URL`.

If a deploy silently does nothing after the pull, check
`docker service ps --no-trunc <service>` on the server: the Dokploy UI does not
always show the error.

---

## Yearly checklist

The club runs on **two different years**, and they do not turn over on the same
date:

| | Runs | Named after | Turns over | Code |
| --- | --- | --- | --- | --- |
| **XC season** | 1 Oct – 30 Sep | the year it ends in (1 Oct 2026 – 30 Sep 2027 = **2027**) | 1 October, **automatically** | `xcSeasonYear()` in `lib/xc-season.ts` |
| **Membership year** | 1 Jan – 31 Dec, on sale from when registrations open | the year it covers | when you set `MEMBERSHIP_YEAR_ON_SALE`, **by hand** | `membershipYearOnSale()` in `lib/membership-sale.ts` |

The admin stats group memberships and payments by the year they are for
(`user_membership.year`, `payment.year`), not by date, so a payment made in
December for next year counts in next year. Who counts as a **current
member** is a separate question: whoever holds a membership valid today, so
last year's members stay members until their card expires on 31 December, and
whoever renews early counts at once (`isMembershipValid` in
`lib/membership-year.ts`). It does not depend on the year on sale.

Calendar at a glance (example for 2027):

| When | What |
| --- | --- |
| September 2026 | Prepare XC 2027: tasks, rules, assets |
| **30 Sep – 1 Oct 2026** | Create the XC 2027 edition (script) |
| October 2026 | Hand out the XC 2026 certificates at the social dinner |
| Early December 2026 | Prepare the 2027 membership: Flycard coupons, texts (and the Stripe price, if the fee changes) |
| Late in the season (optional) | Set `MEMBERSHIP_SALES_OPEN=false` and redeploy, so nobody buys the old year by mistake |
| **When registrations open** (mid-December) | Set `MEMBERSHIP_YEAR_ON_SALE=2027` (and `MEMBERSHIP_SALES_OPEN=true` if you closed them) and redeploy: check that the purchase works |

### XC Montegrappa: new season (by 1 October)

The code switches season by itself on 1 October (UTC). What it cannot do is
create the edition in the database. **Until the edition exists, the XC section
shows no tasks and enrollment fails with 404.**

1. **Tasks** (only if they change). `scripts/newXcEdition.ts` copies
   **all** tasks of the previous edition into the new one.
   - New task: upload its map, QR code and `.tsk`/`.xctsk` file to the public
     bucket (`scripts/uploadXcPublicAssets.ts` uploads a local
     `public/xcmontegrappa/` folder; it is not in git). Then add the
     `xc_task` row and link it to the new edition in `xc_edition_tasks`.
     `scripts/seedXcTasks.ts` + `scripts/input/xc-tasks.ts` show the shape.
   - Removed task: delete its `xc_edition_tasks` row **for the new edition
     only**. Keep the `xc_task` row, because past submissions point to it.
   - Changed points: careful, `xc_task` rows are shared between editions.
     Editing `points` changes the past leaderboards too. Create a new task
     instead.
   - Remember the per-category vs. global task numbering in `lib/xc-task.ts`
     (QR code URLs).
2. **Rules**. If there is a new version of the regulations PDF, add it to
   `public/docs/` and update the link in **both**
   `app/(public)/xc/page.tsx` and `components/modals/enroll-xcedition-modal.tsx`
   (currently `REGOLAMENTO v.1.4.pdf`).
3. **Thresholds**. `xc_editions.min_points` / `max_points` default to 700 /
   1000. Edit the new row if the rules change them.
4. **Create the edition**: set `EDITION_YEAR` in `scripts/newXcEdition.ts`
   to the new season and run it against production:

   ```bash
   pnpm prod tsx scripts/newXcEdition.ts
   ```

   It copies the previous edition's tasks, marks the new edition active and
   deactivates the old one. Run it **on the evening of 30 September or the
   morning of 1 October**:
   - Too early: the leaderboard's default view jumps to the new, empty edition
     while the old season is still running. Uploads still go to the right
     season; only the default view is affected.
   - Too late: from 1 October 00:00 UTC the site already looks for the new
     edition, and the XC section is broken until it exists.
5. **Check**: `/xc` shows the new year, the task pages load, a test
   enrollment works, and the previous edition is still selectable in the
   leaderboards.
6. **October**: certificates are handed out at the social dinner. The final
   leaderboards are in `/xc/<category>/leaderboard` with the old edition
   selected.

Copy in `messages/*.json` describes the season without hard-coded years, so it
does not need yearly edits.

### Membership: new year (when registrations open)

The year on sale is the `MEMBERSHIP_YEAR_ON_SALE` env var, so registrations
open on the day you choose. Get everything below **ready before** you switch
it. A membership is defined by its year alone: there is no row to create for
it. To stop sales of the old year in the meantime, set
`MEMBERSHIP_SALES_OPEN=false`: the membership page then says registrations
are closed and checkout refuses.
Example for 2027:

1. **Stripe price**: nothing to do unless the fee changes. One product and
   one price serve every year. Checkout finds the price by its **lookup key**
   `vlm_membership`, never by id (ids differ between test and live mode), and
   shows the year itself. The amount on the site and of admin-recorded
   payments is read from the same price. To change the fee:
   1. In **test mode**, add a new price to the membership product and move
      the `vlm_membership` lookup key to it (Stripe's "transfer lookup key"
      option; a key belongs to one price per mode). Try it on preview.
   2. Do the same in **live mode**, then archive the old price.

   The site caches the price it shows for up to 5 minutes; checkout always
   reads it fresh.
2. **Flycard coupons**. Every new member is assigned a coupon code for the
   discounted Flycard (`coupon` table, `year = 2027`, `type = 'socio'`, `user_id` empty),
   which is sent in the confirmation email. Load the codes received from the
   Consorzio Vivere il Grappa, **enough for the whole year** (2026: ~300
   members). Put the statement in a file and run
   `pnpm prod db:execute coupons.sql`:

   ```sql
   INSERT INTO coupon (id, code, year, type)
   SELECT gen_random_uuid()::text, code, 2027, 'socio'
   FROM unnest(ARRAY['CODE1', 'CODE2' /* … */]) AS code;
   ```

   If the coupons run out, payments still succeed (online and by an admin):
   the confirmation email and the success page tell the member the club will
   send the code, and a `membership: no Flycard coupon left to assign`
   warning is logged. Send those codes by hand once you have new ones. Keep an
   eye on how many are left (unassigned 2027 rows in
   `pnpm prod db:studio`, filtering `coupon` by `year` and empty `user_id`).
3. **Code**, only if something changed:
   - `messages/it.json`, `messages/en.json` and `messages/de.json`, section
     `MembershipPage.promo`, `MembershipPage.previous_flycard` (members'
     Flycard valid to 31 January, date also in `MembershipInfo.tsx`) and
     `PurchaseConfirmation.coupon.description`: the Flycard terms (price,
     dates), if the agreement with the Consorzio changes. The rest of the
     membership copy takes the year from `membershipYearOnSale()` and the
     price from Stripe.
4. **Open registrations**: in Dokploy, set `MEMBERSHIP_YEAR_ON_SALE=2027` on
   the production app (and `MEMBERSHIP_SALES_OPEN=true`, or remove it, if
   sales were closed) and redeploy (an env change, no rebuild). From then:
   - the site sells 2027 memberships;
   - 2026 members stay members (`/soci`, members-only events, the live map,
     the QR verification) until their card expires on 31 December, and
     whoever renews counts as a 2027 member at once.
5. **Check**: buy a membership end to end (test mode, or a real one you then
   refund). The payment, the 2027 `user_membership` row and the coupon
   assignment should all appear, and the confirmation email with the coupon
   should arrive. Check that `/membership` shows the right year and price.
   Check that the Stripe webhook is delivering (Stripe dashboard → Webhooks).
