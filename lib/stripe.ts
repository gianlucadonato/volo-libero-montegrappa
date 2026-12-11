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
