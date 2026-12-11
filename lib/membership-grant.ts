import "server-only";

import { sendPaymentConfirmationEmail } from "@/emails/sendPaymentConfirmationEmail";
import { logger } from "@/lib/logger";
import { prisma } from "@/lib/prisma";
import {
	type Membership,
	type Payment,
	Prisma,
} from "@/prisma/generated/client";

/** The payment that pays for a membership, minus what the grant fills in. */
export type MembershipPaymentInput = Omit<
	Prisma.PaymentUncheckedCreateInput,
	"userId" | "product" | "year" | "id" | "createdAt" | "updatedAt"
>;

export type GrantResult =
	/** New member: payment, membership and coupon written, email sent. */
	| { status: "granted"; payment: Payment; couponCode: string | null }
	/**
	 * This Checkout Session was already recorded: nothing written again.
	 * `duplicate` when it was recorded as `already_member` (refund needed).
	 */
	| {
			status: "already_processed";
			payment: Payment;
			couponCode: string | null;
			duplicate: boolean;
	  }
	/** Paid, but already a member for that year: payment kept for a refund. */
	| { status: "already_member"; payment: Payment; couponCode: string | null };

type Tx = Prisma.TransactionClient;

/**
 * A payment recorded by hand for a membership the user already holds. Thrown
 * inside the transaction, so nothing is written: unlike a card payment, there
 * is no money to keep track of for a refund.
 */
export class MembershipAlreadyHeldError extends Error {
	constructor() {
		super("membership_already_exists");
		this.name = "MembershipAlreadyHeldError";
	}
}

/**
 * Grants a membership against a payment. The one place that does it, for the
 * Stripe flow (`fulfillCheckout`) and for payments an admin records by hand.
 *
 * Everything is written in one transaction, so a failure leaves nothing half
 * done for a retry to trip over. A payment carrying a Checkout Session id is
 * recorded once: a second run, from a Stripe retry or from the success page
 * racing the webhook, finds it (or collides on the unique index) and returns
 * `already_processed` without writing or emailing again.
 *
 * Grants for the same user run one at a time (the user row is locked), so two
 * different payments landing together cannot both see "not a member yet": the
 * second one finds the membership and becomes `already_member`.
 *
 * The year and the validity come from the membership that was paid for, never
 * from the year currently on sale, which may have moved on by the time a
 * delayed webhook lands.
 */
export async function grantMembership({
	userId,
	membershipId,
	payment: paymentInput,
}: {
	userId: string;
	membershipId: string;
	payment: MembershipPaymentInput;
}): Promise<GrantResult> {
	const log = logger.child({ userId, membershipId });
	const sessionId = paymentInput.stripeCheckoutSessionId ?? undefined;

	let result: GrantResult & { membership: Membership };
	try {
		result = await prisma.$transaction(async (tx) => {
			await tx.$queryRaw`SELECT id FROM users WHERE id = ${userId} FOR UPDATE`;
			const membership = await tx.membership.findUniqueOrThrow({
				where: { id: membershipId },
			});

			if (sessionId) {
				const existing = await tx.payment.findUnique({
					where: { stripeCheckoutSessionId: sessionId },
				});
				if (existing) {
					return {
						status: "already_processed" as const,
						payment: existing,
						couponCode: await findCouponCode(tx, userId, membership.year),
						duplicate: await isDuplicate(tx, existing),
						membership,
					};
				}
			}

			const held = await tx.userMembership.findUnique({
				where: { userId_membershipId: { userId, membershipId } },
			});
			// Recorded by hand: refuse rather than record a second payment.
			if (held && !sessionId) throw new MembershipAlreadyHeldError();

			const payment = await tx.payment.create({
				data: {
					description: `Tesseramento VLM ${membership.year}`,
					...paymentInput,
					userId,
					product: membershipId,
					year: membership.year,
				},
			});

			if (held) {
				// Paid by card: keep the payment, it has to be refunded.
				return {
					status: "already_member" as const,
					payment,
					couponCode: await findCouponCode(tx, userId, membership.year),
					membership,
				};
			}

			await tx.userMembership.create({
				data: {
					userId,
					membershipId,
					year: membership.year,
					status: "active",
					description: membership.name,
					validFrom: membership.validFrom ?? new Date(),
					validUntil:
						membership.validUntil ??
						new Date(Date.UTC(membership.year, 11, 31, 23, 59, 59)),
				},
			});

			return {
				status: "granted" as const,
				payment,
				couponCode: await claimCoupon(tx, userId, membership.year),
				membership,
			};
		});
	} catch (error) {
		// Two runs for the same session at once: the other one won the insert.
		// Any other unique violation is rethrown, for the caller to retry.
		const payment =
			sessionId && isUniqueViolation(error)
				? await prisma.payment.findUnique({
						where: { stripeCheckoutSessionId: sessionId },
					})
				: null;
		if (payment) {
			const membership = await prisma.membership.findUniqueOrThrow({
				where: { id: membershipId },
			});
			return {
				status: "already_processed",
				payment,
				couponCode: await findCouponCode(prisma, userId, membership.year),
				duplicate: await isDuplicate(prisma, payment),
			};
		}
		throw error;
	}

	const { membership, ...grant } = result;
	if (grant.status === "already_processed") {
		log.info({ paymentId: grant.payment.id }, "membership: already processed");
		return grant;
	}
	if (grant.status === "already_member") {
		// Money was taken for a membership the user already holds: someone has
		// to refund it, so this is a warning rather than an info line.
		log.warn(
			{ paymentId: grant.payment.id, year: membership.year },
			"membership: paid again by an existing member, refund needed",
		);
		return grant;
	}

	log.info(
		{
			paymentId: grant.payment.id,
			year: membership.year,
			couponAssigned: Boolean(grant.couponCode),
		},
		"membership: granted",
	);
	if (!grant.couponCode) {
		log.warn(
			{ year: membership.year },
			"membership: no Flycard coupon left to assign",
		);
	}
	await sendConfirmation(grant.payment, membership.year, grant.couponCode);
	return grant;
}

/**
 * Assigns one free Flycard coupon to the user, or returns the one they already
 * hold for that year. The row is locked and skipped by concurrent claims, so
 * two payments at the same moment never receive the same code.
 */
async function claimCoupon(
	tx: Tx,
	userId: string,
	year: number,
): Promise<string | null> {
	const held = await findCouponCode(tx, userId, year);
	if (held) return held;
	const claimed = await tx.$queryRaw<{ code: string }[]>`
		UPDATE coupon SET "userId" = ${userId}
		WHERE id = (
			SELECT id FROM coupon
			WHERE "userId" IS NULL AND year = ${year} AND type = 'socio'
			ORDER BY created_at, id
			LIMIT 1
			FOR UPDATE SKIP LOCKED
		)
		RETURNING code`;
	return claimed[0]?.code ?? null;
}

/**
 * Whether a recorded payment came after another one for the same membership,
 * i.e. it was kept as `already_member`. Grants for a user are serialised and
 * the granting payment is written first, so the earliest one is the grant.
 */
async function isDuplicate(
	db: Tx | typeof prisma,
	payment: Payment,
): Promise<boolean> {
	const first = await db.payment.findFirst({
		where: { userId: payment.userId, product: payment.product },
		orderBy: [{ createdAt: "asc" }, { id: "asc" }],
		select: { id: true },
	});
	return Boolean(first && first.id !== payment.id);
}

async function findCouponCode(
	db: Tx | typeof prisma,
	userId: string,
	year: number,
): Promise<string | null> {
	const coupon = await db.coupon.findFirst({
		where: { userId, year, type: "socio" },
		orderBy: { createdAt: "asc" },
	});
	return coupon?.code ?? null;
}

/**
 * The confirmation email, after the transaction: the membership is granted
 * whatever happens to the email, and a mail failure must not fail the webhook
 * (Stripe would retry a payment that is already recorded).
 */
async function sendConfirmation(
	payment: Payment,
	year: number,
	couponCode: string | null,
) {
	try {
		const user = await prisma.user.findUniqueOrThrow({
			where: { id: payment.userId },
		});
		await sendPaymentConfirmationEmail({ user, payment, year, couponCode });
	} catch (error) {
		logger.error(
			{ err: error, paymentId: payment.id, userId: payment.userId },
			"membership: confirmation email failed",
		);
	}
}

function isUniqueViolation(error: unknown) {
	return (
		error instanceof Prisma.PrismaClientKnownRequestError &&
		error.code === "P2002"
	);
}
