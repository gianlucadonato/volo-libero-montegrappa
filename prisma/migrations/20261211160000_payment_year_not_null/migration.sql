-- Contract step of payment.year (see 20261211150000_payment_year). Apply only
-- once the version that always writes the year is live: rows inserted by the
-- previous version in between are filled in here, with the same rules.
UPDATE "payment" p SET "year" = m."year" FROM "membership" m
WHERE p."year" IS NULL AND p."product" = m."id";

UPDATE "payment" SET "year" = substring("description" from '(20[0-9]{2})')::int
WHERE "year" IS NULL AND "description" ~ '20[0-9]{2}';
UPDATE "payment" SET "year" = substring("slug" from '(20[0-9]{2})')::int
WHERE "year" IS NULL AND "slug" ~ '20[0-9]{2}';

UPDATE "payment" SET "year" = extract(year from "created_at")::int
	+ CASE WHEN "created_at" >= make_timestamp(extract(year from "created_at")::int, 12, 15, 0, 0, 0) THEN 1 ELSE 0 END
WHERE "year" IS NULL;

ALTER TABLE "payment" ALTER COLUMN "year" SET NOT NULL;
