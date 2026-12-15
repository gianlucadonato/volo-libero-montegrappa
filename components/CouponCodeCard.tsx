"use client";

import { useFormatter, useTranslations } from "next-intl";
import {
	Card,
	CardContent,
	CardDescription,
	CardHeader,
	CardTitle,
} from "@/components/ui/card";
import type { CouponNotice } from "@/lib/flycard-coupon";

export default function CouponCodeCard({
	couponCode,
	couponNotice,
	year,
}: {
	/** Null when there is no coupon: `couponNotice` says why. */
	couponCode: string | null;
	couponNotice: CouponNotice | null;
	/** The membership year paid for. */
	year: number;
}) {
	const t = useTranslations("PurchaseSuccessCard");
	const tCoupon = useTranslations("FlycardCoupon");
	const format = useFormatter();

	if (!couponCode && couponNotice?.kind === "too_late") {
		return (
			<Card className="mt-8">
				<CardHeader className="flex flex-col items-center justify-center text-center">
					<CardTitle>
						<div className="text-xl">{tCoupon("too_late_title", { year })}</div>
					</CardTitle>
					<CardDescription className="max-w-prose">
						{tCoupon("too_late", {
							year,
							date: format.dateTime(couponNotice.until, {
								day: "numeric",
								month: "long",
								year: "numeric",
								timeZone: "Europe/Rome",
							}),
						})}
					</CardDescription>
				</CardHeader>
			</Card>
		);
	}

	return (
		<Card className="mt-8">
			<CardHeader className="flex flex-col items-center justify-center text-center">
				<CardTitle>
					<div className="text-xl">Codice Sconto Flycard</div>
				</CardTitle>
				<CardDescription>
					Usa questo codice per ottenere uno sconto sull&apos;acquisto della
					flycard (10euro) sul sito{" "}
					<a
						href="https://flycard.vivereilgrappa.it/"
						target="_blank"
						rel="noopener"
					>
						www.flycard.vivereilgrappa.it
					</a>
				</CardDescription>
			</CardHeader>
			<CardContent className="flex flex-col items-center justify-center text-center">
				<div className="my-2 w-[250px]">
					{couponCode ? (
						<>
							<div>Il tuo codice coupon:</div>
							<div className="mt-1 text-2xl">
								<a
									href="https://flycard.vivereilgrappa.it/sale/flycard-details"
									target="_blank"
									rel="noreferrer"
								>
									<strong>{couponCode}</strong>
								</a>
							</div>
						</>
					) : (
						<div>{t("coupon_pending")}</div>
					)}
				</div>
			</CardContent>
		</Card>
	);
}
