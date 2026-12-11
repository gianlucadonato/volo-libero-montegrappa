import { headers } from "next/headers";
import { NextResponse } from "next/server";
import type Stripe from "stripe";
import { auth } from "@/auth";
import { env } from "@/env";
import { ONBOARDING_ERRORS } from "@/helpers/onboarding";
import { logger } from "@/lib/logger";
import { membershipYearOnSale } from "@/lib/membership-year";
import { metrics } from "@/lib/metrics";
import { getOnboardingStatus } from "@/lib/onboarding";
import { prisma } from "@/lib/prisma";
import { stripe } from "@/lib/stripe";

export const POST = async (req: Request) => {
	const requestId = crypto.randomUUID();
	const log = logger.child({ requestId, route: "/api/stripe/checkout" });
	const endTimer = metrics.httpDuration.startTimer({
		method: "POST",
		route: "/api/stripe/checkout",
	});

	const session = await auth.api.getSession({
		headers: await headers(),
	});
	if (!session?.user) {
		endTimer();
		metrics.httpRequests.inc({
			method: "POST",
			route: "/api/stripe/checkout",
			status: "401",
		});
		return new Response("Not authenticated", { status: 401 });
	}

	// The member register needs the full profile (fiscal code, address...), so
	// nobody pays before verifying the email and completing it.
	const onboarding = await getOnboardingStatus(session.user.id);
	if (onboarding !== "complete") {
		endTimer();
		metrics.httpRequests.inc({
			method: "POST",
			route: "/api/stripe/checkout",
			status: "403",
		});
		return Response.json(
			{ error: ONBOARDING_ERRORS[onboarding ?? "unverified"] },
			{ status: 403 },
		);
	}

	try {
		const data = await req.json();
		const locale = data.locale;

		const membership = await prisma.membership.findFirst({
			where: { year: membershipYearOnSale() },
		});
		if (!membership?.stripePriceId) {
			log.error(
				{ userId: session.user.id, membershipId: membership?.id },
				"no membership with a Stripe price on sale for checkout",
			);
			endTimer();
			metrics.httpRequests.inc({
				method: "POST",
				route: "/api/stripe/checkout",
				status: "500",
			});
			return new NextResponse("Internal Server", { status: 500 });
		}

		// The page only hides the button: a stale tab or a second tab can still
		// get here, and a second payment would have to be refunded by hand.
		const held = await prisma.userMembership.findUnique({
			where: {
				userId_membershipId: {
					userId: session.user.id,
					membershipId: membership.id,
				},
			},
		});
		if (held) {
			log.info(
				{ userId: session.user.id, membershipId: membership.id },
				"checkout refused: already a member",
			);
			endTimer();
			metrics.httpRequests.inc({
				method: "POST",
				route: "/api/stripe/checkout",
				status: "409",
			});
			return Response.json({ error: "ALREADY_MEMBER" }, { status: 409 });
		}

		const checkoutSession: Stripe.Checkout.Session =
			await stripe.checkout.sessions.create({
				line_items: [
					{
						price: membership.stripePriceId,
						quantity: 1,
					},
				],
				mode: "payment",
				// The success page fulfils the session itself, so it needs its id.
				success_url: `${env.NEXT_PUBLIC_APP_URL}/membership/success?session_id={CHECKOUT_SESSION_ID}`,
				cancel_url: `${env.NEXT_PUBLIC_APP_URL}/membership`,
				customer_email: session.user.email?.toString(),
				locale,
				metadata: {
					userId: session.user.id.toString(),
					membershipId: membership.id.toString(),
					slug: membership.slug,
				},
			});
		log.info(
			{ userId: session.user.id, checkoutSessionId: checkoutSession.id },
			"stripe checkout session created",
		);
		endTimer();
		metrics.httpRequests.inc({
			method: "POST",
			route: "/api/stripe/checkout",
			status: "200",
		});
		// Only what the browser needs: the session also carries the email and
		// the metadata, which it has no use for.
		return NextResponse.json({
			result: { url: checkoutSession.url },
			ok: true,
		});
	} catch (error) {
		log.error(
			{ err: error, userId: session.user.id },
			"stripe checkout session creation failed",
		);
		endTimer();
		metrics.httpRequests.inc({
			method: "POST",
			route: "/api/stripe/checkout",
			status: "500",
		});
		return new NextResponse("Internal Server", { status: 500 });
	}
};
