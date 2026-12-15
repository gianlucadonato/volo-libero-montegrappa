import "server-only";

import { sendPaymentConfirmationEmail } from "@/emails/sendPaymentConfirmationEmail";
import {
	type CouponNotice,
	couponNotice,
	isCouponOver,
	italianDay,
} from "@/lib/flycard-coupon";
import { logger } from "@/lib/logger";
import { prisma } from "@/lib/prisma";
import { type Payment, Prisma } from "@/prisma/generated/client";
import { couponDeadline } from "@/store/coupons";

/** The payment that pays for a membership, minus what the grant fills in. */
export type MembershipPaymentInput = Omit<
	Prisma.PaymentUncheckedCreateInput,
	"userId" | "year" | "id" | "createdAt" | "updatedAt"
>;

/**
 * The membership's Flycard coupon: its code, or why there is none (too late
 * in the year, or none left).
 */
export type CouponOutcome =
	| { couponCode: string; couponNotice: null }
	| { couponCode: null; couponNotice: CouponNotice };

export type GrantResult =
	/** New member: payment, membership and coupon written, email sent. */
	(
		| { status: "granted"; payment: Payment }
		/**
		 * This Checkout Session was already recorded: nothing written again.
		 * `duplicate` when it was recorded as `already_member` (refund needed).
		 */
		| { status: "already_processed"; payment: Payment; duplicate: boolean }
		/** Paid, but already a member for that year: payment kept for a refund. */
		| { status: "already_member"; payment: Payment }
	) &
		CouponOutcome;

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
 * The year is the one that was paid for, never the year currently on sale,
 * which may have moved on by the time a delayed webhook lands. The membership
 * is valid from the payment until 31 December of that year.
 */
export async function grantMembership({
	userId,
	year,
	payment: paymentInput,
}: {
	userId: string;
	year: number;
	payment: MembershipPaymentInput;
}): Promise<GrantResult> {
	const log = logger.child({ userId, year });
	const sessionId = paymentInput.stripeCheckoutSessionId ?? undefined;

	let grant: GrantResult;
	try {
		grant = await prisma.$transaction(async (tx) => {
			await tx.$queryRaw`SELECT id FROM users WHERE id = ${userId} FOR UPDATE`;

			if (sessionId) {
				const existing = await tx.payment.findUnique({
					where: { stripeCheckoutSessionId: sessionId },
				});
				if (existing) {
					return {
						status: "already_processed" as const,
						payment: existing,
						duplicate: await isDuplicate(tx, existing),
						...(await heldCoupon(tx, userId, year, existing.createdAt)),
					};
				}
			}

			const held = await tx.userMembership.findUnique({
				where: { userId_year_type: { userId, year, type: "CLUB" } },
			});
			// Recorded by hand: refuse rather than record a second payment.
			if (held && !sessionId) throw new MembershipAlreadyHeldError();

			const payment = await tx.payment.create({
				data: {
					description: `Tesseramento VLM ${year}`,
					...paymentInput,
					userId,
					year,
				},
			});

			if (held) {
				// Paid by card: keep the payment, it has to be refunded.
				return {
					status: "already_member" as const,
					payment,
					...(await heldCoupon(tx, userId, year, held.validFrom)),
				};
			}

			const membership = await tx.userMembership.create({
				data: {
					userId,
					year,
					type: "CLUB",
					paymentId: payment.id,
					validFrom: payment.createdAt,
					// The last valid day, at midnight UTC (see lib/membership-year.ts).
					validUntil: new Date(Date.UTC(year, 11, 31)),
				},
			});

			return {
				status: "granted" as const,
				payment,
				...(await claimCoupon(tx, {
					userId,
					year,
					membershipId: membership.id,
					joinedAt: payment.createdAt,
				})),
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
			return {
				status: "already_processed",
				payment,
				duplicate: await isDuplicate(prisma, payment),
				...(await heldCoupon(prisma, userId, year, payment.createdAt)),
			};
		}
		throw error;
	}

	if (grant.status === "already_processed") {
		log.info({ paymentId: grant.payment.id }, "membership: already processed");
		return grant;
	}
	if (grant.status === "already_member") {
		// Money was taken for a membership the user already holds: someone has
		// to refund it, so this is a warning rather than an info line.
		log.warn(
			{ paymentId: grant.payment.id, year: year },
			"membership: paid again by an existing member, refund needed",
		);
		return grant;
	}

	log.info(
		{
			paymentId: grant.payment.id,
			year: year,
			couponAssigned: Boolean(grant.couponCode),
			couponNotice: grant.couponNotice?.kind,
		},
		"membership: granted",
	);
	if (grant.couponNotice?.kind === "pending") {
		log.warn({ year: year }, "membership: no Flycard coupon left to assign");
	}
	await sendConfirmation(grant.payment, year, grant);
	return grant;
}

/**
 * Gives the new membership its Flycard coupon: the one the user already holds
 * for that year if any (linked to the membership if it was not yet), otherwise
 * a free one from the pool. The pool row is locked and skipped by concurrent
 * claims, so two payments at the same moment never receive the same code.
 *
 * Only a code still valid on the day of joining is handed out (its last valid
 * day counts in full, in Italian time): joining later in the year grants the
 * membership without a coupon, and the notice says why.
 */
async function claimCoupon(
	tx: Tx,
	{
		userId,
		year,
		membershipId,
		joinedAt,
	}: { userId: string; year: number; membershipId: number; joinedAt: Date },
): Promise<CouponOutcome> {
	const held = await findCoupon(tx, userId, year);
	if (held && !isCouponOver(held.validUntil, joinedAt)) {
		if (held.membershipId === null) {
			await tx.coupon.update({
				where: { id: held.id },
				data: { membershipId },
			});
		}
		return { couponCode: held.code, couponNotice: null };
	}
	const claimed = await tx.$queryRaw<{ code: string }[]>`
		UPDATE coupon SET "userId" = ${userId}, membership_id = ${membershipId}
		WHERE id = (
			SELECT id FROM coupon
			WHERE "userId" IS NULL AND year = ${year} AND type = 'socio'
				AND (
					valid_until IS NULL
					OR (valid_until AT TIME ZONE 'UTC' AT TIME ZONE 'Europe/Rome')::date
						>= ${italianDay(joinedAt)}::date
				)
			ORDER BY created_at, id
			LIMIT 1
			FOR UPDATE SKIP LOCKED
		)
		RETURNING code`;
	const code = claimed[0]?.code;
	if (code) return { couponCode: code, couponNotice: null };
	return {
		couponCode: null,
		couponNotice: couponNotice(await couponDeadline(year, tx), joinedAt),
	};
}

/**
 * The coupon of a membership granted earlier, or why it has none. The notice
 * is worked out from the day the membership started (`joinedAt` when the row
 * carries no date).
 */
async function heldCoupon(
	db: Tx | typeof prisma,
	userId: string,
	year: number,
	joinedAt: Date | null,
): Promise<CouponOutcome> {
	const coupon = await findCoupon(db, userId, year);
	if (coupon) return { couponCode: coupon.code, couponNotice: null };
	const membership = await db.userMembership.findUnique({
		where: { userId_year_type: { userId, year, type: "CLUB" } },
		select: { validFrom: true },
	});
	return {
		couponCode: null,
		couponNotice: couponNotice(
			await couponDeadline(year, db),
			membership?.validFrom ?? joinedAt ?? new Date(),
		),
	};
}

/**
 * Whether a recorded payment was kept as `already_member`: it granted nothing,
 * so no membership points at it.
 */
async function isDuplicate(
	db: Tx | typeof prisma,
	payment: Payment,
): Promise<boolean> {
	const granted = await db.userMembership.findUnique({
		where: { paymentId: payment.id },
		select: { id: true },
	});
	return !granted;
}

/**
 * The user's coupon for the year: the one linked to their membership first,
 * then the oldest unlinked one (a few users hold extra codes from before
 * claims were deduplicated).
 */
function findCoupon(db: Tx | typeof prisma, userId: string, year: number) {
	return db.coupon.findFirst({
		where: { userId, year, type: "socio" },
		orderBy: [
			{ membershipId: { sort: "asc", nulls: "last" } },
			{ createdAt: "asc" },
		],
		select: { id: true, code: true, membershipId: true, validUntil: true },
	});
}

/**
 * The confirmation email, after the transaction: the membership is granted
 * whatever happens to the email, and a mail failure must not fail the webhook
 * (Stripe would retry a payment that is already recorded).
 */
async function sendConfirmation(
	payment: Payment,
	year: number,
	coupon: CouponOutcome,
) {
	try {
		const user = await prisma.user.findUniqueOrThrow({
			where: { id: payment.userId },
		});
		await sendPaymentConfirmationEmail({
			user,
			payment,
			year,
			couponCode: coupon.couponCode,
			couponNotice: coupon.couponNotice,
		});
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
