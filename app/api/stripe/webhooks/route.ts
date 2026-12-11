import { headers } from "next/headers";
import type Stripe from "stripe";
import { env } from "@/env";
import { logger } from "@/lib/logger";
import { metrics } from "@/lib/metrics";
import { prisma } from "@/lib/prisma";
import { stripe } from "@/lib/stripe";
import { chargeMethod, fulfillCheckout } from "@/lib/stripe-fulfilment";

export async function POST(req: Request) {
	const requestId = crypto.randomUUID();
	const log = logger.child({ requestId, route: "/api/stripe/webhooks" });
	const endTimer = metrics.httpDuration.startTimer({
		method: "POST",
		route: "/api/stripe/webhooks",
	});

	const body = await req.text();
	const requestHeaders = await headers();
	const signature = requestHeaders.get("Stripe-Signature");
	if (!signature) {
		endTimer();
		metrics.httpRequests.inc({
			method: "POST",
			route: "/api/stripe/webhooks",
			status: "400",
		});
		return new Response("Webhook Error: Missing Stripe-Signature header", {
			status: 400,
		});
	}

	let event: Stripe.Event;
	try {
		event = stripe.webhooks.constructEvent(
			body,
			signature,
			env.STRIPE_WEBHOOK_SECRET,
		);
	} catch (error) {
		metrics.stripeWebhookErrors.inc();
		log.error({ err: error }, "stripe webhook signature verification failed");
		const message =
			error instanceof Error ? error.message : "Unknown webhook error";
		endTimer();
		metrics.httpRequests.inc({
			method: "POST",
			route: "/api/stripe/webhooks",
			status: "400",
		});
		return new Response(`Webhook Error: ${message}`, { status: 400 });
	}

	log.info({ eventType: event.type }, "stripe webhook received");
	metrics.stripeWebhookEvents.inc({ event_type: event.type });

	switch (event.type) {
		// A delayed method (SEPA, bank transfer) completes the session unpaid and
		// pays later: fulfilCheckout only grants once Stripe says it is paid, so
		// both events go through it. It is idempotent, so retries are harmless,
		// and a failure answers 500 for Stripe to retry.
		case "checkout.session.completed":
		case "checkout.session.async_payment_succeeded": {
			const result = await fulfillCheckout(event.data.object.id);
			log.info(
				{ eventType: event.type, status: result.status },
				"stripe webhook: checkout fulfilment done",
			);
			break;
		}
		case "checkout.session.async_payment_failed":
			// Nothing was granted for an unpaid session, so there is nothing to undo.
			log.warn(
				{
					checkoutSessionId: event.data.object.id,
					userId: event.data.object.metadata?.userId,
				},
				"stripe webhook: delayed payment failed",
			);
			break;
		// Superseded: fulfilment now reads the charge itself. Still handled while
		// the endpoint is subscribed to it, so earlier sessions get their receipt.
		case "charge.updated":
			await handleChargeUpdated(event.data.object, log);
			break;
		default:
			log.warn(
				{ eventType: event.type },
				"stripe webhook: unhandled event type",
			);
	}

	endTimer();
	metrics.httpRequests.inc({
		method: "POST",
		route: "/api/stripe/webhooks",
		status: "200",
	});
	return new Response(null, { status: 200 });
}

async function handleChargeUpdated(
	charge: Stripe.Charge,
	log: ReturnType<typeof logger.child>,
) {
	log.info(
		{ chargeId: charge.id, paymentIntent: charge.payment_intent },
		"handling charge.updated",
	);
	if (!charge.paid || !charge.payment_intent) {
		log.warn(
			{ chargeId: charge.id },
			"charge not paid or missing payment_intent, skipping",
		);
		return;
	}
	try {
		const res = await prisma.payment.updateMany({
			where: {
				stripePaymentIntentId: charge.payment_intent as string,
			},
			data: {
				stripeChargeId: charge.id,
				stripePaymentMethod: chargeMethod(charge),
				stripeReceiptUrl: charge.receipt_url,
			},
		});
		log.info(
			{ chargeId: charge.id, updatedCount: res.count },
			"payment updated with charge details",
		);
	} catch (err) {
		log.error({ err, chargeId: charge.id }, "charge update failed");
		throw new StripeAPIError("handleChargeUpdated failed");
	}
}

class StripeAPIError extends Error {
	constructor(message: string | undefined) {
		super(message);
		this.name = "StripeAPIError";
	}
}
