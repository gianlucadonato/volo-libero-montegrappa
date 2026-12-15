/**
 * Whether a membership makes its holder a member, from the membership alone.
 *
 * A membership counts from the moment it is paid until its last valid day,
 * whatever year is on sale: someone renewing for 2027 on 20 December 2026 is a
 * member at once, and a 2026 card counts until 31 December 2026 included. The
 * year on sale (`membershipYearOnSale()` in `lib/membership-sale.ts`) only
 * decides what can be bought, so forgetting to move it on never keeps an
 * expired card valid.
 *
 * Pure and date-based, so client components can use it too.
 */

type MembershipValidity = {
	year: number;
	validUntil?: Date | string | null;
};

/**
 * `validUntil` holds the last valid day (stored at midnight UTC), so the whole
 * of that day counts. Rows without it fall back to 31 December of their year.
 */
export function isMembershipValid(
	membership: MembershipValidity,
	now: Date = new Date(),
): boolean {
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
	const today = startOfUtcDay(now);
	return {
		OR: [
			{ validUntil: { gte: today } },
			// Without `validUntil`, a row lasts until 31 December of its year.
			{ validUntil: null, year: { gte: today.getUTCFullYear() } },
		],
	};
}

function startOfUtcDay(date: Date): Date {
	return new Date(
		Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()),
	);
}

/**
 * The seasons the profile card selector offers, newest first: from
 * `latestYear` (the year on sale while sales are open, otherwise the current
 * year) back to the year the account was opened, with no gaps. A season the
 * user holds a card for is always included, even outside that range.
 */
export function profileCardYears({
	latestYear,
	signupYear,
	heldYears,
}: {
	latestYear: number;
	signupYear: number;
	heldYears: number[];
}): number[] {
	const newest = Math.max(latestYear, ...heldYears);
	const oldest = Math.min(signupYear, newest, ...heldYears);
	return Array.from({ length: newest - oldest + 1 }, (_, i) => newest - i);
}
