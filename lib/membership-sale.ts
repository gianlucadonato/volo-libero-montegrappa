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
