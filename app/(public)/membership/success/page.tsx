import { redirect } from "next/navigation";
import { getTranslations } from "next-intl/server";
import CouponCodeCard from "@/components/CouponCodeCard";
import PurchaseSuccessCard from "@/components/PurchaseSuccessCard";
import TelegramCard from "@/components/TelegramCard";
import {
	Card,
	CardDescription,
	CardHeader,
	CardTitle,
} from "@/components/ui/card";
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
		result = await fulfillCheckout(sessionId);
	} catch (error) {
		// An unknown session id, or Stripe unreachable: the webhook still
		// fulfils a real payment, and the membership page shows it.
		logger.warn(
			{ err: error, checkoutSessionId: sessionId, userId: user.id },
			"membership success page: could not fulfil the session",
		);
		redirect("/membership");
	}

	if (result.status === "not_membership") redirect("/membership");
	if (result.status !== "unpaid" && result.payment.userId !== user.id) {
		redirect("/membership");
	}

	return (
		<div className="font-mono">
			<div className="container mb-6">
				{result.status === "unpaid" ? (
					<PaymentPendingCard />
				) : (
					<>
						<PurchaseSuccessCard
							alreadyMember={result.status === "already_member"}
						/>
						<CouponCodeCard couponCode={result.couponCode} />
					</>
				)}
				<div>
					<TelegramCard />
				</div>
			</div>
		</div>
	);
}

/** A delayed method (bank transfer, SEPA): paid later, granted on the webhook. */
async function PaymentPendingCard() {
	const t = await getTranslations("PurchaseSuccessCard");
	return (
		<Card className="mt-8">
			<CardHeader className="flex flex-col items-center justify-center text-center">
				<CardTitle>
					<div className="text-xl">{t("pending_title")}</div>
				</CardTitle>
				<CardDescription>{t("pending_description")}</CardDescription>
			</CardHeader>
		</Card>
	);
}
