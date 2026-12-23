import { redirect } from "next/navigation";
import PurchaseConfirmation from "@/components/membership/PurchaseConfirmation";
import { constructMetadata, siteConfig } from "@/config/site";
import { withCallbackUrl } from "@/helpers/authRedirect";
import { logger } from "@/lib/logger";
import { getSessionUser } from "@/lib/session";
import { type FulfilResult, fulfillCheckout } from "@/lib/stripe-fulfilment";

export const metadata = constructMetadata({
	title: `Conferma Iscrizione - ${siteConfig.name}`,
	description: "Iscrizione avvenuta con successo!",
});

/**
 * Where Stripe Checkout sends the member back, with `?session_id=`.
 *
 * The page fulfils the session itself rather than waiting for the webhook:
 * Stripe redirects at once, the webhook often lands seconds later, and the
 * member would otherwise see no coupon. `fulfillCheckout` is idempotent, so
 * whichever of the two runs second changes nothing. Without a paid session of
 * the logged-in user the page claims nothing.
 */
export default async function MembershipSuccessPage({
	searchParams,
}: {
	searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
	const { session_id: sessionId } = await searchParams;
	if (typeof sessionId !== "string" || !sessionId.startsWith("cs_")) {
		redirect("/membership");
	}

	const user = await getSessionUser();
	if (!user) {
		redirect(
			withCallbackUrl(
				"/login",
				`/membership/success?session_id=${encodeURIComponent(sessionId)}`,
			),
		);
	}

	let result: FulfilResult;
	try {
		result = await fulfillCheckout(sessionId, { forUserId: user.id });
	} catch (error) {
		// An unknown session id, or Stripe unreachable: the webhook still
		// fulfils a real payment, and the membership page shows it.
		logger.warn(
			{ err: error, checkoutSessionId: sessionId, userId: user.id },
			"membership success page: could not fulfil the session",
		);
		redirect("/membership");
	}

	// Someone else's session, or one that was never paid (abandoned, expired,
	// failed): nothing to confirm. The membership page shows the real state.
	if (
		result.status === "not_membership" ||
		result.status === "other_user" ||
		result.status === "unpaid"
	) {
		redirect("/membership");
	}
	// A payment from someone who was already a member, now or on an earlier
	// visit to this page: it will be refunded.
	const alreadyMember =
		result.status === "already_member" ||
		(result.status === "already_processed" && result.duplicate);

	return (
		<PurchaseConfirmation
			purchase={
				// A delayed method (bank transfer, SEPA) is paid later, and the
				// membership granted on the webhook.
				result.status === "pending"
					? null
					: {
							year: result.payment.year,
							alreadyMember,
							couponCode: result.couponCode,
							couponNotice: result.couponNotice,
						}
			}
		/>
	);
}
