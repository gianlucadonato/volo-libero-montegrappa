/**
 * Catch-up for the #189 expand migration (20261221100000_user_dates_expand).
 *
 * The migration fills the new date columns from the `dd/mm/yyyy` strings, but
 * a profile saved by the previous version afterwards updates only the string.
 * Run this right after the deploy:
 *
 *   pnpm prod --yes tsx scripts/backfillUserDates.ts
 *
 * Idempotent: until the contract step the strings are the source of truth, so
 * every date is recomputed from its string, with the same rules as the
 * migration. Then it lists the values it could not turn into a date (by user
 * id and column, without the values: they are personal data), for follow-up.
 */
import { prisma } from "@/lib/prisma";

// Same function as the migration. pg_temp lives in one session, so everything
// runs inside one transaction, on one connection.
const PARSE_FUNCTION = `
CREATE FUNCTION pg_temp.vlm_parse_it_date(s text, lo date, hi date)
RETURNS date LANGUAGE plpgsql AS $$
DECLARE
	d date;
BEGIN
	IF s IS NULL OR btrim(s) !~ '^\\d{2}/\\d{2}/\\d{4}$' THEN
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
END $$`;

const RECOMPUTE = `
UPDATE "users" SET
	"birth_date" = pg_temp.vlm_parse_it_date("date_of_birth", DATE '1900-01-01', CURRENT_DATE),
	"vds_released_on" = pg_temp.vlm_parse_it_date("vds_release_date", DATE '1970-01-01', CURRENT_DATE),
	"medical_exam_valid_until" = pg_temp.vlm_parse_it_date("medical_exam_valid_date", DATE '2000-01-01', (CURRENT_DATE + INTERVAL '5 years')::date)
WHERE "birth_date" IS DISTINCT FROM pg_temp.vlm_parse_it_date("date_of_birth", DATE '1900-01-01', CURRENT_DATE)
	OR "vds_released_on" IS DISTINCT FROM pg_temp.vlm_parse_it_date("vds_release_date", DATE '1970-01-01', CURRENT_DATE)
	OR "medical_exam_valid_until" IS DISTINCT FROM pg_temp.vlm_parse_it_date("medical_exam_valid_date", DATE '2000-01-01', (CURRENT_DATE + INTERVAL '5 years')::date)`;

// A non-empty string that gave no date: a typo, "Invalid Date", a half-filled
// mask. The user has to enter it again (the profile form shows it empty).
const UNPARSED = `
SELECT id, 'date_of_birth' AS "column" FROM "users"
	WHERE btrim(coalesce("date_of_birth", '')) <> '' AND "birth_date" IS NULL
UNION ALL
SELECT id, 'vds_release_date' FROM "users"
	WHERE btrim(coalesce("vds_release_date", '')) <> '' AND "vds_released_on" IS NULL
UNION ALL
SELECT id, 'medical_exam_valid_date' FROM "users"
	WHERE btrim(coalesce("medical_exam_valid_date", '')) <> '' AND "medical_exam_valid_until" IS NULL
ORDER BY 2, 1`;

async function main() {
	// Connect first: through `pnpm prod`'s SSH tunnel, opening the connection
	// takes longer than the 2 s a transaction waits to start by default (P2028).
	await prisma.$queryRaw`SELECT 1`;
	const { updated, unparsed } = await prisma.$transaction(
		async (tx) => {
			await tx.$executeRawUnsafe(PARSE_FUNCTION);
			const updated = await tx.$executeRawUnsafe(RECOMPUTE);
			const unparsed =
				await tx.$queryRawUnsafe<{ id: string; column: string }[]>(UNPARSED);
			return { updated, unparsed };
		},
		{ maxWait: 30_000, timeout: 120_000 },
	);

	console.log(`users updated: ${updated}`);
	if (unparsed.length > 0) {
		console.log(
			`${unparsed.length} values could not be read as a date (stored as null):`,
		);
		console.table(unparsed);
	} else {
		console.log("Every non-empty date string was read as a date.");
	}
}

main().finally(() => prisma.$disconnect());
