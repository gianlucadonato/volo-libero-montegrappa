import { render } from "@react-email/components";
import { PaymentConfirmationEmail } from "@/emails/template/payment-confirmation-email";
import { logger } from "@/lib/logger";
import { sendMail } from "@/lib/sendMail";
import type { Payment, User } from "@/prisma/generated/client";

export const sendPaymentConfirmationEmail = async ({
	user,
	payment,
	year,
	couponCode,
}: {
	user: User;
	payment: Payment;
	year: number;
	couponCode: string | null;
}) => {
	if (!user) {
		logger.error("payment confirmation email skipped: user not found");
		return;
	}
	if (!payment) {
		logger.error(
			{ userId: user.id },
			"payment confirmation email skipped: payment not found",
		);
		return;
	}

	const emailHtml = await render(
		PaymentConfirmationEmail({ user, payment, year, couponCode }),
	);
	const text = await render(
		PaymentConfirmationEmail({ user, payment, year, couponCode }),
		{ plainText: true },
	);

	await sendMail({
		sendTo: user.email,
		subject: "Conferma del tuo tesseramento al Club V.L. Montegrappa",
		text,
		html: emailHtml,
	});
};
