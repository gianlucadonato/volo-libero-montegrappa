/**
 * Fills in the charge id, payment method and receipt URL of Stripe payments
 * that were saved without them (the webhook used to miss them when the charge
 * was not ready yet, and `charge.updated` did not always fix it).
 *
 * Dry run by default; --apply writes. The payments live in production while
 * the key in .env is a test key, so the live key is passed on its own:
 *   STRIPE_LIVE_API_SECRET=rk_live_... pnpm prod tsx scripts/backfillStripeReceipts.ts
 *   STRIPE_LIVE_API_SECRET=rk_live_... pnpm prod tsx scripts/backfillStripeReceipts.ts --apply
 * A restricted key with read access to PaymentIntents and Charges is enough.
 */
import Stripe from "stripe";
import { prisma } from "@/lib/prisma";
import { chargeMethod, STRIPE_API_VERSION } from "@/lib/stripe";

const apply = process.argv.includes("--apply");

async function main() {
	const key = process.env.STRIPE_LIVE_API_SECRET;
	if (!key || !/^(sk|rk)_live_/.test(key)) {
		throw new Error(
			"Set STRIPE_LIVE_API_SECRET to a live secret or restricted key.",
		);
	}
	const stripe = new Stripe(key, { apiVersion: STRIPE_API_VERSION });

	const payments = await prisma.payment.findMany({
		where: { stripePaymentIntentId: { not: null }, stripeChargeId: null },
		select: { id: true, stripePaymentIntentId: true, createdAt: true },
		orderBy: { createdAt: "asc" },
	});
	console.log(
		`${payments.length} payments without a charge${apply ? "" : " (dry run, --apply to write)"}`,
	);

	const counts = { updated: 0, noCharge: 0, failed: 0 };
	for (const payment of payments) {
		const intentId = payment.stripePaymentIntentId as string;
		try {
			const intent = await stripe.paymentIntents.retrieve(intentId, {
				expand: ["latest_charge"],
			});
			const charge = intent.latest_charge;
			if (!charge || typeof charge === "string") {
				counts.noCharge++;
				console.log(
					`- ${payment.id} ${intentId}: no charge (${intent.status})`,
				);
				continue;
			}
			const data = {
				stripeChargeId: charge.id,
				stripePaymentMethod: chargeMethod(charge),
				stripeReceiptUrl: charge.receipt_url,
			};
			console.log(
				`${apply ? "✓" : "·"} ${payment.id} ${intentId} → ${charge.id} ${data.stripePaymentMethod ?? "?"}`,
			);
			if (apply) {
				await prisma.payment.update({ where: { id: payment.id }, data });
			}
			counts.updated++;
		} catch (error) {
			counts.failed++;
			console.error(
				`✗ ${payment.id} ${intentId}: ${error instanceof Error ? error.message : error}`,
			);
		}
	}
	console.log(
		`${apply ? "Updated" : "Would update"} ${counts.updated}, no charge ${counts.noCharge}, failed ${counts.failed}`,
	);
}

main()
	.catch((error) => {
		console.error(error);
		process.exitCode = 1;
	})
	.finally(() => prisma.$disconnect());
