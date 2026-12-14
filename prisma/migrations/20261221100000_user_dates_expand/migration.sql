-- #189, expand step. Adds real `date` columns next to the `dd/mm/yyyy` strings
-- and fills them in. The strings stay the source of truth until the contract
-- step: this version writes both (updateUser), and reads the strings.
--
-- Safe to apply before or after the deploy. A profile saved by the previous
-- version after this runs updates only the string: run the catch-up right
-- after the deploy, which recomputes every date from its string:
--
--   pnpm prod --yes tsx scripts/backfillUserDates.ts

-- AlterTable
ALTER TABLE "users" ADD COLUMN     "birth_date" DATE,
ADD COLUMN     "medical_exam_valid_until" DATE,
ADD COLUMN     "vds_released_on" DATE;

-- Strict dd/mm/yyyy, a day that exists, within [lo, hi]; anything else NULL.
-- make_date raises on 31/02 or year 0, which the handler turns into NULL, so
-- one bad value cannot fail the migration. Same rules as parseProfileDate in
-- lib/italian-date.ts.
CREATE FUNCTION pg_temp.vlm_parse_it_date(s text, lo date, hi date)
RETURNS date LANGUAGE plpgsql AS $$
DECLARE
	d date;
BEGIN
	IF s IS NULL OR btrim(s) !~ '^\d{2}/\d{2}/\d{4}$' THEN
		RETURN NULL;
	END IF;
	d := make_date(
		split_part(btrim(s), '/', 3)::int,
		split_part(btrim(s), '/', 2)::int,
		split_part(btrim(s), '/', 1)::int
	);
	IF d < lo OR d > hi THEN
		RETURN NULL;
	END IF;
	RETURN d;
EXCEPTION WHEN others THEN
	RETURN NULL;
END $$;

UPDATE "users" SET
	"birth_date" = pg_temp.vlm_parse_it_date("date_of_birth", DATE '1900-01-01', CURRENT_DATE),
	"vds_released_on" = pg_temp.vlm_parse_it_date("vds_release_date", DATE '1970-01-01', CURRENT_DATE),
	"medical_exam_valid_until" = pg_temp.vlm_parse_it_date("medical_exam_valid_date", DATE '2000-01-01', (CURRENT_DATE + INTERVAL '5 years')::date);
