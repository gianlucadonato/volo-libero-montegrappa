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
 * The lookup key of the membership price. Price ids differ between test and
 * live mode ("Copy to live mode" makes new ones), the lookup key does not: the
 * price carries the same key in both modes and the code finds it in either.
 * It holds for every year: a new price is needed only when the fee changes,
 * and the key is then moved to it.
 */
export const MEMBERSHIP_PRICE_LOOKUP_KEY = "vlm_membership";

export type MembershipPrice = {
	id: string;
	/** In the smallest currency unit (cents), as Stripe gives it. */
	unitAmount: number;
	currency: string;
};

/** The active membership price, or null when no price carries the key. */
export async function findMembershipPrice(): Promise<MembershipPrice | null> {
	const prices = await stripe.prices.list({
		lookup_keys: [MEMBERSHIP_PRICE_LOOKUP_KEY],
		active: true,
		limit: 1,
	});
	const price = prices.data[0];
	if (!price || price.unit_amount == null) return null;
	return {
		id: price.id,
		unitAmount: price.unit_amount,
		currency: price.currency,
	};
}

const DISPLAY_TTL_MS = 5 * 60 * 1000;
let displayCache: { at: number; price: MembershipPrice | null } | null = null;

/**
 * The membership price for showing on the site, cached for a few minutes so
 * every page view does not call Stripe. Anything that charges uses
 * `findMembershipPrice()`, which is always fresh.
 */
export async function membershipPriceForDisplay(): Promise<MembershipPrice | null> {
	if (displayCache && Date.now() - displayCache.at < DISPLAY_TTL_MS) {
		return displayCache.price;
	}
	const price = await findMembershipPrice();
	displayCache = { at: Date.now(), price };
	return price;
}
