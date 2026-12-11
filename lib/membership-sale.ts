import "server-only";
import { env } from "@/env";

/**
 * The membership year on sale, set by hand with `MEMBERSHIP_YEAR_ON_SALE`
 * because the day registrations open changes from year to year. Moving it on
 * takes an env change and a redeploy, no rebuild (yearly checklist in the
 * README). Its `membership` row, Stripe price and coupons must exist first.
 *
 * Server-only: client components get the year as a prop.
 */
export function membershipYearOnSale(): number {
	return env.MEMBERSHIP_YEAR_ON_SALE;
}

/**
 * Whether members can buy a membership right now (`MEMBERSHIP_SALES_OPEN`,
 * open unless set to "false"). Closing sales only stops new purchases: Stripe
 * sessions already paid are still fulfilled, and admins can still record
 * payments by hand.
 */
export function membershipSalesOpen(): boolean {
	return env.MEMBERSHIP_SALES_OPEN;
}
