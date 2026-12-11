import Stripe from "stripe";

import { env } from "@/env";

export const STRIPE_API_VERSION = "2026-11-18.endive";

export const stripe = new Stripe(env.STRIPE_API_SECRET, {
	apiVersion: STRIPE_API_VERSION,
	typescript: true,
});

/** The wallet when there is one (apple_pay, google_pay...), else the method type. */
export function chargeMethod(charge: Stripe.Charge): string | null {
	return (
		charge.payment_method_details?.card?.wallet?.type ??
		charge.payment_method_details?.type ??
		null
	);
}

/**
 * The lookup key of a year's membership price. Price ids differ between test
 * and live mode ("Copy to live mode" makes new ones), the lookup key does not:
 * set the same key on the price in both modes and the code finds it in either.
 */
export function membershipPriceLookupKey(year: number): string {
	return `vlm_membership_${year}`;
}

/** The id of the active price for a year's membership, or null when there is none. */
export async function findMembershipPriceId(
	year: number,
): Promise<string | null> {
	const prices = await stripe.prices.list({
		lookup_keys: [membershipPriceLookupKey(year)],
		active: true,
		limit: 1,
	});
	return prices.data[0]?.id ?? null;
}
