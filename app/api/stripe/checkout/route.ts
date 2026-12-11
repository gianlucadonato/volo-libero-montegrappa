import { headers } from "next/headers";
import { NextResponse } from "next/server";
import { getTranslations } from "next-intl/server";
import type Stripe from "stripe";
import { auth } from "@/auth";
import { env } from "@/env";
import { ONBOARDING_ERRORS } from "@/helpers/onboarding";
import { defaultLocale, locales } from "@/i18n/config";
import { logger } from "@/lib/logger";
import {
	membershipSalesOpen,
	membershipYearOnSale,
} from "@/lib/membership-sale";
import { getOnboardingStatus } from "@/lib/onboarding";
import { prisma } from "@/lib/prisma";
import {
	findMembershipPrice,
	MEMBERSHIP_PRICE_LOOKUP_KEY,
	stripe,
} from "@/lib/stripe";

export const POST = async (req: Request) => {
	const requestId = crypto.randomUUID();
	const log = logger.child({ requestId, route: "/api/stripe/checkout" });

	const session = await auth.api.getSession({
		headers: await headers(),
	});
	if (!session?.user) {
		return new Response("Not authenticated", { status: 401 });
	}

	// The member register needs the full profile (fiscal code, address...), so
	// nobody pays before verifying the email and completing it.
	// Checked first: with sales closed there is nothing to complete a profile for.
	if (!membershipSalesOpen()) {
		log.info({ userId: session.user.id }, "checkout refused: sales closed");
		return Response.json({ error: "SALES_CLOSED" }, { status: 403 });
	}
	const onboarding = await getOnboardingStatus(session.user.id);
	if (onboarding !== "complete") {
		return Response.json(
			{ error: ONBOARDING_ERRORS[onboarding ?? "unverified"] },
			{ status: 403 },
		);
	}

	try {
		const data = await req.json();
		const locale = data.locale;
		const t = await getTranslations({
			locale: locales.includes(locale) ? locale : defaultLocale,
			namespace: "StripeCheckout",
		});

		const membership = await prisma.membership.findFirst({
			where: { year: membershipYearOnSale() },
		});
		if (!membership) {
			log.error(
				{ userId: session.user.id, year: membershipYearOnSale() },
				"no membership on sale for checkout",
			);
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
			return Response.json({ error: "ALREADY_MEMBER" }, { status: 409 });
		}

		// Found by lookup key, not by a stored id: price ids differ between
		// Stripe test and live mode, so a stored one only works in one of them.
		const price = await findMembershipPrice();
		if (!price) {
			log.error(
				{
					userId: session.user.id,
					membershipId: membership.id,
					lookupKey: MEMBERSHIP_PRICE_LOOKUP_KEY,
				},
				"no active Stripe price with the membership lookup key",
			);
			return new NextResponse("Internal Server", { status: 500 });
		}

		const checkoutSession: Stripe.Checkout.Session =
			await stripe.checkout.sessions.create({
				line_items: [
					{
						price: price.id,
						quantity: 1,
					},
				],
				mode: "payment",
				// The product and price serve every year, so the year is shown here.
				custom_text: {
					submit: {
						message: t("submit_message", { year: membership.year }),
					},
				},
				payment_intent_data: {
					description: `Membership ${membership.year}`,
				},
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
		return new NextResponse("Internal Server", { status: 500 });
	}
};
