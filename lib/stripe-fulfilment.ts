import "server-only";

import type Stripe from "stripe";
import { logger } from "@/lib/logger";
import { type GrantResult, grantMembership } from "@/lib/membership-grant";
import { prisma } from "@/lib/prisma";
import { chargeMethod, stripe } from "@/lib/stripe";

export type FulfilResult =
	| GrantResult
	/** Completed with a delayed method (SEPA, bank transfer) still processing. */
	| { status: "pending" }
	/** Not paid: still open, expired, or a delayed payment that failed. */
	| { status: "unpaid" }
	/** Not a membership checkout: no user or year in its metadata. */
	| { status: "not_membership" }
	/** The session belongs to someone other than `forUserId`: nothing done. */
	| { status: "other_user" };

/**
 * Turns a paid Checkout Session into a membership. Safe to call any number of
 * times for the same session: the webhook calls it, Stripe retries it, and the
 * success page calls it too, so a member never waits on a late webhook.
 *
 * The session is read back from Stripe rather than taken from the caller, so
 * only what Stripe says counts, and only once it says the money is in:
 * `payment_status === "paid"`. With a delayed method (SEPA, bank transfer) the
 * session completes unpaid, and the grant happens on
 * `checkout.session.async_payment_succeeded` instead.
 */
export async function fulfillCheckout(
	sessionId: string,
	{ forUserId }: { forUserId?: string } = {},
): Promise<FulfilResult> {
	const log = logger.child({ checkoutSessionId: sessionId });
	const session = await stripe.checkout.sessions.retrieve(sessionId, {
		// The charge carries the wallet and the receipt, so they are stored with
		// the payment instead of waiting for a charge.updated event.
		expand: ["payment_intent.latest_charge"],
	});

	const userId = session.metadata?.userId;
	const year = await membershipYear(session.metadata);
	if (!userId || !year) {
		log.warn("stripe: checkout session is not a membership purchase");
		return { status: "not_membership" };
	}
	// The success page passes the logged-in user: someone else's session is
	// left to the webhook, and its state is not shown.
	if (forUserId && forUserId !== userId) {
		log.warn({ userId, forUserId }, "stripe: checkout session of another user");
		return { status: "other_user" };
	}

	const paymentIntent = session.payment_intent as Stripe.PaymentIntent | null;
	if (session.payment_status !== "paid") {
		const pending =
			session.status === "complete" && paymentIntent?.status === "processing";
		log.info(
			{
				userId,
				sessionStatus: session.status,
				paymentStatus: session.payment_status,
				paymentIntentStatus: paymentIntent?.status,
			},
			"stripe: checkout session not paid, nothing granted",
		);
		return { status: pending ? "pending" : "unpaid" };
	}

	const charge = paymentIntent?.latest_charge as Stripe.Charge | null;

	return grantMembership({
		userId,
		year,
		payment: {
			paymentMethod: "card",
			amount: session.amount_total ?? 0,
			stripeCheckoutSessionId: session.id,
			stripePaymentIntentId: paymentIntent?.id ?? null,
			stripeChargeId: charge?.id ?? null,
			stripePaymentMethod: charge ? chargeMethod(charge) : null,
			stripeReceiptUrl: charge?.receipt_url ?? null,
		},
	});
}

/**
 * The membership year a session paid for. Sessions created before #190 name
 * the `membership` row instead: they expire within a day, so this fallback
 * goes with that table.
 */
async function membershipYear(
	metadata: Stripe.Metadata | null,
): Promise<number | null> {
	const year = Number(metadata?.year);
	if (Number.isInteger(year) && year > 0) return year;
	if (!metadata?.membershipId) return null;
	const membership = await prisma.membership.findUnique({
		where: { id: metadata.membershipId },
		select: { year: true },
	});
	return membership?.year ?? null;
}
