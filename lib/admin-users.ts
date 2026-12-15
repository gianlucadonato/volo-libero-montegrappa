/**
 * How a user stands for one membership season, as the admin users table shows
 * and filters it. Pure, so the table (a client component) and the tests share it.
 *
 * Only club memberships count: the 2025 Flycard rows ride on the club row next
 * to them and say nothing about membership on their own.
 */

type MembershipRow = {
	year: number;
	type: string;
	paymentId?: string | null;
	createdAt: Date | string;
};

type PaymentRow = { id: string; createdAt: Date | string };

/**
 * - `new`: member for the season, for the first time.
 * - `renewed`: member for the season, and for some season before it.
 * - `lapsed`: member the season before, not this one.
 * - `none`: neither.
 */
export type SeasonStanding = "new" | "renewed" | "lapsed" | "none";

/** What the membership filter can ask for. */
export const MEMBERSHIP_FILTERS = [
	"members",
	"new",
	"renewed",
	"lapsed",
	"non_members",
] as const;
export type MembershipFilter = (typeof MEMBERSHIP_FILTERS)[number];

const clubYears = (memberships: MembershipRow[]) =>
	new Set(memberships.filter((m) => m.type === "CLUB").map((m) => m.year));

export function seasonStanding(
	memberships: MembershipRow[],
	season: number,
): SeasonStanding {
	const years = clubYears(memberships);
	if (years.has(season)) {
		return [...years].some((year) => year < season) ? "renewed" : "new";
	}
	return years.has(season - 1) ? "lapsed" : "none";
}

/** Whether a standing passes the membership filter. */
export function matchesMembershipFilter(
	filter: MembershipFilter,
	standing: SeasonStanding,
): boolean {
	switch (filter) {
		case "members":
			return standing === "new" || standing === "renewed";
		case "non_members":
			// Lapsed members are non-members too; "lapsed" narrows to them.
			return standing === "lapsed" || standing === "none";
		default:
			return standing === filter;
	}
}

/**
 * When the user became a member for the season: the day of the payment that
 * bought the membership, or the row's own `createdAt` when it has no payment
 * linked. Null when they are not a member for that season.
 */
export function seasonMembershipDate(
	user: { memberships: MembershipRow[]; payments?: PaymentRow[] },
	season: number,
): Date | null {
	const membership = user.memberships.find(
		(m) => m.type === "CLUB" && m.year === season,
	);
	if (!membership) return null;
	const payment = membership.paymentId
		? user.payments?.find((p) => p.id === membership.paymentId)
		: undefined;
	return new Date(payment?.createdAt ?? membership.createdAt);
}

/** Calendar year a date falls in, in Italy (where the club and its admins are). */
export function italianYear(date: Date | string): number {
	return Number(
		new Intl.DateTimeFormat("en", {
			year: "numeric",
			timeZone: "Europe/Rome",
		}).format(new Date(date)),
	);
}
