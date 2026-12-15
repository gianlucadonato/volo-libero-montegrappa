"use client";

import { Receipt } from "lucide-react";
import { useFormatter, useTranslations } from "next-intl";
import type { Payment } from "@/prisma/generated/client";

/**
 * The user's payments as a list that reads on a phone: what it was for and
 * when on the left, the amount and the receipt on the right.
 */
export function ProfilePayments({ payments }: { payments: Payment[] }) {
	const t = useTranslations("ProfileView");
	const tMethod = useTranslations("PaymentsTable");
	const format = useFormatter();

	return (
		<section aria-labelledby="profile-payments">
			<h2
				id="profile-payments"
				className="font-heading text-2xl uppercase md:text-3xl"
			>
				<span className="highlight">{t("payments")}</span>
			</h2>
			<ul className="mt-6 divide-y rounded-3xl border bg-card">
				{payments.map((payment) => (
					<li
						key={payment.id}
						className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2 px-5 py-4 sm:px-6"
					>
						<div className="min-w-0">
							<p className="font-medium">
								{payment.description ?? t("payment_fallback")}
							</p>
							<p className="text-sm text-muted-foreground">
								{format.dateTime(new Date(payment.createdAt), {
									day: "numeric",
									month: "long",
									year: "numeric",
								})}
								{" · "}
								{tMethod(payment.paymentMethod)}
							</p>
						</div>
						<div className="flex items-center gap-4">
							<span className="font-semibold tabular-nums">
								{format.number(payment.amount / 100, {
									style: "currency",
									currency: "EUR",
								})}
							</span>
							{payment.stripeReceiptUrl && (
								<a
									href={payment.stripeReceiptUrl}
									target="_blank"
									rel="noopener noreferrer"
									className="inline-flex h-9 items-center gap-1.5 rounded-full border px-3 text-sm font-medium transition-colors hover:border-brand-lime hover:bg-brand-lime hover:text-brand-ink focus-visible:ring-2 focus-visible:ring-brand-navy focus-visible:outline-none"
								>
									<Receipt className="size-4" aria-hidden />
									{t("receipt")}
								</a>
							)}
						</div>
					</li>
				))}
			</ul>
		</section>
	);
}
