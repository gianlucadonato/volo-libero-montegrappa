-- The membership year a payment is for. The admin dashboard groups payments
-- by it instead of by date, so the year no longer depends on when sales open.
--
-- Nullable for now (expand/contract): the version still running when this is
-- applied inserts payments without it. Once the new version, which always
-- writes it, is live, 20261211160000_payment_year_not_null fills in anything
-- inserted in between and makes it NOT NULL.
ALTER TABLE "payment" ADD COLUMN "year" INTEGER;

-- Payments that store the membership id in "product".
UPDATE "payment" p SET "year" = m."year" FROM "membership" m WHERE p."product" = m."id";

-- Older ones (no product, or two ids in one string) name their year in the
-- description, "Tesseramento VLM 2025", or else in the slug.
UPDATE "payment" SET "year" = substring("description" from '(20[0-9]{2})')::int
WHERE "year" IS NULL AND "description" ~ '20[0-9]{2}';
UPDATE "payment" SET "year" = substring("slug" from '(20[0-9]{2})')::int
WHERE "year" IS NULL AND "slug" ~ '20[0-9]{2}';

-- Anything left falls back to the old date rule: from 15 December, next year.
UPDATE "payment" SET "year" = extract(year from "created_at")::int
	+ CASE WHEN "created_at" >= make_timestamp(extract(year from "created_at")::int, 12, 15, 0, 0, 0) THEN 1 ELSE 0 END
WHERE "year" IS NULL;

CREATE INDEX "payment_year_idx" ON "payment"("year");
