/**
 * Pure helpers for the admin dashboard: everything here works on plain values
 * so it can be tested without a database. The queries live in
 * `store/admin-dashboard.ts`.
 */

const DAY = 24 * 60 * 60 * 1000;

/** Shifts a date by whole years, keeping month and day (29 Feb → 28 Feb). */
export function shiftYears(date: Date, years: number): Date {
	const shifted = new Date(date);
	shifted.setUTCFullYear(date.getUTCFullYear() + years);
	// 29 Feb into a non-leap year rolls to 1 Mar: pull it back.
	if (shifted.getUTCDate() !== date.getUTCDate()) shifted.setUTCDate(0);
	return shifted;
}

/** The last instant of a membership year: memberships run to 31 December. */
export function yearEnd(year: number): Date {
	return new Date(Date.UTC(year + 1, 0, 1) - 1);
}

/**
 * The moment the dashboard compares against. A year still running (or not
 * started) is compared up to today, and last year up to the same day a year
 * earlier; a finished year is compared whole.
 */
export function comparisonCutoff(year: number, now: Date): Date {
	const end = yearEnd(year);
	return now < end ? now : end;
}

/** Counts the dates on or before a cutoff. */
export function countUpTo(dates: Date[], cutoff: Date): number {
	let count = 0;
	for (const date of dates) if (date <= cutoff) count++;
	return count;
}

export type PacePoint = {
	/** ISO date (yyyy-mm-dd) on this year's calendar. */
	date: string;
	current: number | null;
	previous: number | null;
};

/**
 * Running totals of members over a season, week by week, for the year shown
 * and the one before, laid on the same calendar so the two lines can be
 * compared day for day. Sales open before the year starts (in December), so
 * the axis starts on 1 November of the year before. This year's line stops at
 * `now`: the future has no members yet, and a flat line would claim it does.
 */
export function paceSeries(
	year: number,
	currentDates: Date[],
	previousDates: Date[],
	now: Date,
): PacePoint[] {
	const start = Date.UTC(year - 1, 10, 1);
	const end = yearEnd(year).getTime();
	const sortedCurrent = [...currentDates].sort((a, b) => +a - +b);
	const sortedPrevious = previousDates
		.map((date) => shiftYears(date, 1))
		.sort((a, b) => +a - +b);

	const points: PacePoint[] = [];
	let ci = 0;
	let pi = 0;
	for (let t = start; ; t += 7 * DAY) {
		const point = Math.min(t, end);
		const at = new Date(point);
		while (ci < sortedCurrent.length && +sortedCurrent[ci] <= point) ci++;
		while (pi < sortedPrevious.length && +sortedPrevious[pi] <= point) pi++;
		points.push({
			date: at.toISOString().slice(0, 10),
			current: point <= +now ? ci : null,
			previous: pi,
		});
		if (point === end) break;
	}
	// Close this year's line on today itself rather than on the last weekly tick.
	if (+now > start && +now < end) {
		const today = now.toISOString().slice(0, 10);
		const last = points.findLast((p) => p.current !== null);
		if (last && last.date !== today) {
			last.current = countUpTo(sortedCurrent, now);
		}
	}
	return points;
}

export const AGE_GROUPS = [
	"under30",
	"30s",
	"40s",
	"50s",
	"60s",
	"70plus",
] as const;
export type AgeGroup = (typeof AGE_GROUPS)[number];

/** Whole years between a birth date and a day. */
export function ageOn(birthDate: Date, day: Date): number {
	let age = day.getUTCFullYear() - birthDate.getUTCFullYear();
	const beforeBirthday =
		day.getUTCMonth() < birthDate.getUTCMonth() ||
		(day.getUTCMonth() === birthDate.getUTCMonth() &&
			day.getUTCDate() < birthDate.getUTCDate());
	if (beforeBirthday) age--;
	return age;
}

export function ageGroup(age: number): AgeGroup {
	if (age < 30) return "under30";
	if (age < 40) return "30s";
	if (age < 50) return "40s";
	if (age < 60) return "50s";
	if (age < 70) return "60s";
	return "70plus";
}

/**
 * Province codes for the full names members type in. Covers the provinces
 * members come from; anything else is shown as typed, tidied up.
 */
const PROVINCE_NAMES: Record<string, string> = {
	VICENZA: "VI",
	TREVISO: "TV",
	PADOVA: "PD",
	VENEZIA: "VE",
	VERONA: "VR",
	BELLUNO: "BL",
	ROVIGO: "RO",
	TRENTO: "TN",
	BOLZANO: "BZ",
	MILANO: "MI",
	BERGAMO: "BG",
	BRESCIA: "BS",
	UDINE: "UD",
	PORDENONE: "PN",
	TRIESTE: "TS",
	GORIZIA: "GO",
	BOLOGNA: "BO",
	TORINO: "TO",
	ROMA: "RM",
	MANTOVA: "MN",
	FERRARA: "FE",
	MODENA: "MO",
};

/**
 * One spelling per province: "VI", "Vicenza " and "VICENZA" are all "VI".
 * Returns null when nothing usable was entered.
 */
export function normaliseProvince(value: string | null | undefined) {
	const cleaned = value
		?.replace(/[().]/g, "")
		.replace(/\s+/g, " ")
		.trim()
		.toUpperCase();
	if (!cleaned) return null;
	if (/^[A-Z]{2}$/.test(cleaned)) return cleaned;
	return PROVINCE_NAMES[cleaned] ?? cleaned;
}

/**
 * Counts values and keeps the largest `limit` (ties by name), folding the rest
 * into a single `other` count so a long tail doesn't crowd the list.
 */
export function topCounts(
	values: string[],
	limit: number,
): { items: { name: string; count: number }[]; other: number } {
	const counts = new Map<string, number>();
	for (const value of values) counts.set(value, (counts.get(value) ?? 0) + 1);
	const sorted = [...counts]
		.map(([name, count]) => ({ name, count }))
		.sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));
	return {
		items: sorted.slice(0, limit),
		other: sorted.slice(limit).reduce((sum, { count }) => sum + count, 0),
	};
}

/** Disciplines stored in `users.sport`; anything else counts as "other". */
export const DISCIPLINES = [
	"paragliding",
	"hang_gliding",
	"paramotor",
] as const;
export type Discipline = (typeof DISCIPLINES)[number] | "other";

export function discipline(sport: string | null | undefined): Discipline {
	const key = sport?.trim().toLowerCase().replace("-", "_");
	return (DISCIPLINES as readonly string[]).includes(key ?? "")
		? (key as Discipline)
		: "other";
}
