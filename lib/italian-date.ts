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
	// setUTCFullYear, not Date.UTC: that reads years 0-99 as 1900-1999.
	const date = new Date(0);
	date.setUTCFullYear(year, month - 1, day);
	// 31/02 rolls over into March: a real date reads back unchanged.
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

/** `dd/mm/yyyy` for a `yyyy-mm-dd` string, without going through a `Date`. */
export function isoToItalianDate(value: string) {
	return value.split("-").reverse().join("/");
}

/** Today in Italy as `yyyy-mm-dd`, wherever the code runs. */
export function todayInRome(now: Date = new Date()) {
	return new Intl.DateTimeFormat("en-CA", {
		timeZone: "Europe/Rome",
		year: "numeric",
		month: "2-digit",
		day: "2-digit",
	}).format(now);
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
 * `user_dates_expand` migration.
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

/** The date columns of a user (#189). */
export type ProfileDateColumns = {
	birthDate: Date | null;
	vdsReleasedOn: Date | null;
	medicalExamValidUntil: Date | null;
};

/**
 * The form's `dd/mm/yyyy` fields, from the date columns. The profile form, the
 * onboarding check and the API keep these names and this format.
 */
export function profileDateFields(user: Partial<ProfileDateColumns>) {
	return {
		dateOfBirth: formatItalianDate(user.birthDate),
		vdsReleaseDate: formatItalianDate(user.vdsReleasedOn),
		medicalExamValidDate: formatItalianDate(user.medicalExamValidUntil),
	};
}

/**
 * The date columns, from the form's fields. Only the dates whose field is in
 * `fields`: one left out of an update is left alone.
 */
export function profileDateColumns(fields: {
	dateOfBirth?: string;
	vdsReleaseDate?: string;
	medicalExamValidDate?: string;
}): Partial<ProfileDateColumns> {
	return {
		...("dateOfBirth" in fields && {
			birthDate: parseProfileDate("birthDate", fields.dateOfBirth),
		}),
		...("vdsReleaseDate" in fields && {
			vdsReleasedOn: parseProfileDate("vdsReleasedOn", fields.vdsReleaseDate),
		}),
		...("medicalExamValidDate" in fields && {
			medicalExamValidUntil: parseProfileDate(
				"medicalExamValidUntil",
				fields.medicalExamValidDate,
			),
		}),
	};
}
