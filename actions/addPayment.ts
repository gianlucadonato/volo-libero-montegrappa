"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { logger } from "@/lib/logger";
import {
	grantMembership,
	MembershipAlreadyHeldError,
} from "@/lib/membership-grant";
import { membershipYearOnSale } from "@/lib/membership-sale";
import { PaymentMethodSchema } from "@/lib/payment-method";
import { prisma } from "@/lib/prisma";
import { getSessionUser } from "@/lib/session";
import { findMembershipPrice } from "@/lib/stripe";

const PaymentSchema = z.object({
	userId: z.string(),
	// Recorded by hand: a card payment only ever comes through Stripe.
	paymentMethod: PaymentMethodSchema.exclude(["card"]),
	description: z.string(),
	note: z.string().optional(),
});
type FormData = z.infer<typeof PaymentSchema>;

export default async function addPayment(input: FormData) {
	const log = logger.child({ action: "addPayment" });
	const sessionUser = await getSessionUser();
	if (!sessionUser || sessionUser.role !== "ADMIN") {
		return undefined;
	}
	// A server action is a public endpoint: the form's types are not enforced.
	const parsed = PaymentSchema.safeParse(input);
	if (!parsed.success) {
		return { error: true, message: "invalid_payment" };
	}
	const data = parsed.data;
	try {
		// Deliberately does not touch `user.role`. Membership is the
		// `user_membership` row written below, which carries the year; the role
		// has none, so setting it here only produced a flag that said "member"
		// forever once someone had paid once. Whether a user is a socio is read
		// from the rows, by `isSocio`.
		const user = await prisma.user.findUnique({ where: { id: data.userId } });

		if (!user) {
			return { error: true, message: "User not found" };
		}

		const year = membershipYearOnSale();

		// Checked up front for a quick answer; grantMembership checks again
		// inside its transaction, in case a card payment lands in between.
		const held = await prisma.userMembership.findUnique({
			where: { userId_year_type: { userId: user.id, year, type: "CLUB" } },
		});
		if (held) {
			return { error: true, message: "membership_already_exists" };
		}

		// A bank transfer or cash pays the same fee as a card, so the amount is
		// the Stripe membership price, read here rather than trusted from the form.
		const price = await findMembershipPrice();
		if (!price) {
			log.error("addPayment: no active Stripe membership price");
			return { error: true, message: "membership_price_not_found" };
		}

		// The same grant as a card payment: payment, membership and coupon in
		// one transaction, then the confirmation email.
		const { payment } = await grantMembership({
			userId: user.id,
			year,
			payment: {
				paymentMethod: data.paymentMethod,
				amount: price.unitAmount,
				description: data.description,
				note: data.note,
				createdBy: sessionUser.id,
			},
		});

		revalidatePath("/admin");
		return { success: true, payment };
	} catch (error) {
		if (error instanceof MembershipAlreadyHeldError) {
			return { error: true, message: "membership_already_exists" };
		}
		log.error({ err: error }, "addPayment action failed");
		return { error: true, message: (error as Error).message };
	}
}
