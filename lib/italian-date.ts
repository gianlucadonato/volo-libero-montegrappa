/**
 * Profile dates (birth, VDS release, medical exam) are entered as `dd/mm/yyyy`
 * and were stored as those strings; #189 moves them to `date` columns. These
 * helpers convert between the two. Never use `new Date(value)` on the strings:
 * it reads them as `mm/dd/yyyy`, swapping day and month, or fails outright
 * when the day is above 12.
 *
 * Dates are UTC midnight, which is what Prisma reads and writes for a
 * `@db.Date` column, so the day never shifts with the server's time zone.
 */

/**
 * Parses `dd/mm/yyyy` strictly: two-digit day and month, four-digit year, a day
 * that exists. Anything else, such as the literal "Invalid Date" or a
 * half-filled mask like "12/05/20__", is `null`.
 */
export function parseItalianDate(value: string | null | undefined) {
	const match = value?.trim().match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
	if (!match) return null;
	const [day, month, year] = match.slice(1).map(Number);
	const date = new Date(Date.UTC(year, month - 1, day));
	// Date.UTC rolls 31/02 over into March: a real date reads back unchanged.
	return date.getUTCFullYear() === year &&
		date.getUTCMonth() === month - 1 &&
		date.getUTCDate() === day
		? date
		: null;
}

/** `dd/mm/yyyy` for a date column, "" when there is none. */
export function formatItalianDate(date: Date | null | undefined) {
	if (!date) return "";
	const dd = String(date.getUTCDate()).padStart(2, "0");
	const mm = String(date.getUTCMonth() + 1).padStart(2, "0");
	return `${dd}/${mm}/${date.getUTCFullYear()}`;
}

/** The stored value if it is a valid date, else "" (for a form field). */
export function italianDateOrEmpty(value: string | null | undefined) {
	return parseItalianDate(value) ? (value ?? "").trim() : "";
}

/** Today at UTC midnight, plus `years`. */
function todayPlusYears(years: number) {
	const now = new Date();
	return new Date(
		Date.UTC(now.getUTCFullYear() + years, now.getUTCMonth(), now.getUTCDate()),
	);
}

/**
 * The plausible range of each profile date. A date outside it is a typo
 * (year 0000, 2500) and is stored as null. Kept in step with the SQL in the
 * `user_dates_expand` migration and `scripts/backfillUserDates.ts`.
 */
export const PROFILE_DATE_RANGES = {
	birthDate: {
		from: new Date(Date.UTC(1900, 0, 1)),
		to: () => todayPlusYears(0),
	},
	vdsReleasedOn: {
		from: new Date(Date.UTC(1970, 0, 1)),
		to: () => todayPlusYears(0),
	},
	medicalExamValidUntil: {
		from: new Date(Date.UTC(2000, 0, 1)),
		to: () => todayPlusYears(5),
	},
} as const;

export type ProfileDateField = keyof typeof PROFILE_DATE_RANGES;

/** A profile date for its column: parsed and in range, else null. */
export function parseProfileDate(
	field: ProfileDateField,
	value: string | null | undefined,
) {
	const date = parseItalianDate(value);
	if (!date) return null;
	const range = PROFILE_DATE_RANGES[field];
	return date >= range.from && date <= range.to() ? date : null;
}
