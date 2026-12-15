/**
 * When a Flycard coupon can still be handed out, and what to tell a member
 * who got none.
 *
 * Each year's coupons come with a validity window (`coupon.valid_until`, set
 * when the codes are loaded; usually 1 March). Joining the club stays open all
 * year, but a code is only handed out while it can still be used: whoever
 * joins after the last valid day gets the membership without a coupon, and is
 * told why.
 *
 * The last valid day counts in full, in Italian time, whatever the hour
 * stored with it. Pure and date-based, so client components can use it too.
 */

/** Why a membership has no coupon. */
export type CouponNotice =
	/** Joined after the coupons of that year stopped being valid. */
	| { kind: "too_late"; until: Date }
	/** No code left (or none loaded yet): the club sends one by hand. */
	| { kind: "pending" };

/** The calendar day of an instant in Italy, as `yyyy-mm-dd`. */
export function italianDay(date: Date | string): string {
	return new Intl.DateTimeFormat("en-CA", {
		timeZone: "Europe/Rome",
		year: "numeric",
		month: "2-digit",
		day: "2-digit",
	}).format(new Date(date));
}

/** Whether a coupon's last valid day is behind `at`. No date: never over. */
export function isCouponOver(
	validUntil: Date | string | null | undefined,
	at: Date = new Date(),
): boolean {
	return validUntil ? italianDay(validUntil) < italianDay(at) : false;
}

/**
 * Why a membership taken out at `joinedAt` has no coupon, given the last day
 * any coupon of its year was valid (`deadline`, null when none is loaded or
 * they have no end date).
 */
export function couponNotice(
	deadline: Date | string | null | undefined,
	joinedAt: Date | string,
): CouponNotice {
	return deadline && isCouponOver(deadline, new Date(joinedAt))
		? { kind: "too_late", until: new Date(deadline) }
		: { kind: "pending" };
}
