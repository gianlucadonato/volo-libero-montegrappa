import { currentSeason } from "@/lib/season";

/**
 * The two questions `NEXT_YEAR` used to answer with one constant, bumped by
 * hand on 15 December. Answering both with it dropped every member the moment
 * the next year went on sale, two weeks before their card actually expired.
 *
 * Pure and date-based, so client components can use it too: the season turns
 * over at a fixed UTC instant, the same on the server and in the browser.
 */

/**
 * The membership year on sale: the season in progress. It turns over on
 * 15 December by itself (`lib/season.ts`), so 2027 goes on sale on
 * 15 December 2026 without a deploy. Its `membership` row and Stripe price
 * still have to exist by then (yearly checklist in the README).
 */
export function membershipYearOnSale(now: Date = new Date()): number {
	return currentSeason(now);
}

type MembershipValidity = {
	year: number;
	validUntil?: Date | string | null;
};

/**
 * Whether a membership makes its holder a member right now.
 *
 * - The year on sale (or a later one) counts at once: someone renewing on
 *   20 December is a member for the new year from that moment.
 * - The previous year still counts until its last valid day is over, so the
 *   2026 members stay members until 31 December 2026 included.
 *
 * `validUntil` holds the last valid day (stored at midnight UTC), so the whole
 * of that day counts. Rows without it fall back to 31 December of their year.
 */
export function isMembershipValid(
	membership: MembershipValidity,
	now: Date = new Date(),
): boolean {
	const season = membershipYearOnSale(now);
	if (membership.year >= season) return true;
	if (membership.year < season - 1) return false;
	const lastDay = membership.validUntil
		? new Date(membership.validUntil)
		: new Date(Date.UTC(membership.year, 11, 31));
	return lastDay.getTime() >= startOfUtcDay(now).getTime();
}

/**
 * `isMembershipValid` as a Prisma filter on `user_membership`, for queries
 * that list members (the members page, the live map, the admin users table).
 */
export function validMembershipWhere(now: Date = new Date()) {
	const season = membershipYearOnSale(now);
	const today = startOfUtcDay(now);
	// A previous-year row without `validUntil` lasts until 31 December.
	const previousYearOpen = today.getTime() <= Date.UTC(season - 1, 11, 31);
	return {
		OR: [
			{ year: { gte: season } },
			{ year: season - 1, validUntil: { gte: today } },
			...(previousYearOpen ? [{ year: season - 1, validUntil: null }] : []),
		],
	};
}

function startOfUtcDay(date: Date): Date {
	return new Date(
		Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()),
	);
}
