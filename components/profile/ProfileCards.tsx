"use client";

import { ArrowRight, ChevronDown, Ticket } from "lucide-react";
import Link from "next/link";
import { useFormatter, useTranslations } from "next-intl";
import CopyButton from "@/components/CopyButton";
import MembershipCardDialog from "@/components/membership/MembershipCardDialog";
import { isMembershipValid } from "@/lib/membership-year";
import { cn } from "@/lib/utils";
import type { Coupon, UserMembership } from "@/prisma/generated/client";

/**
 * The membership side of the profile: the card that matters now, the older
 * ones folded away, and the Flycard coupons with their codes ready to copy.
 *
 * "The card that matters now" is the one for the year on sale when the user
 * has it, otherwise their newest valid one. Before, an unbought year on sale
 * took the spot as an empty slot and pushed the card still in force down
 * among the old ones.
 */
export function ProfileCards({
	userId,
	firstName,
	lastName,
	memberId,
	firstYear,
	memberships,
	coupons,
	yearOnSale,
	canBuy,
}: {
	userId: string;
	firstName: string;
	lastName: string;
	memberId: number;
	firstYear: number | null;
	memberships: UserMembership[];
	coupons: Coupon[];
	yearOnSale: number;
	canBuy: boolean;
}) {
	const t = useTranslations("ProfileView");

	// 2025 sold the Flycard as a membership: not a club card.
	const cards = memberships
		.filter((m) => m.type !== "FLYCARD")
		.sort((a, b) => b.year - a.year);
	const current =
		cards.find((m) => m.year === yearOnSale) ??
		cards.find((m) => isMembershipValid(m));
	const past = cards.filter((m) => m !== current);

	// NEXT_PUBLIC_* is inlined into the browser bundle at build time (see CLAUDE.md).
	const verifyUrl = `${process.env.NEXT_PUBLIC_APP_URL ?? ""}/verify/${userId}`;
	const cardProps = {
		firstName,
		lastName,
		memberId,
		sinceYear: firstYear ?? new Date().getFullYear(),
	};

	return (
		<>
			<section
				aria-labelledby="profile-card"
				className="w-full max-w-md md:max-w-none"
			>
				<h2
					id="profile-card"
					className="font-heading text-2xl uppercase md:text-3xl"
				>
					<span className="highlight">{t("card.title")}</span>
				</h2>

				<div className="mt-6">
					{current ? (
						<>
							<MembershipCardDialog
								{...cardProps}
								year={current.year}
								isActive={isMembershipValid(current)}
								verifyUrl={verifyUrl}
								variant="current"
							/>
							<p className="mt-3 text-sm text-muted-foreground">
								{t("card.hint")}
							</p>
						</>
					) : (
						<div className="flex aspect-[1.6/1] w-full flex-col items-center justify-center gap-3 rounded-2xl border-2 border-dashed border-muted-foreground/25 bg-slate-50 p-6 text-center">
							<p className="text-muted-foreground">{t("card.none")}</p>
						</div>
					)}
				</div>

				{canBuy && (
					<Link
						href="/membership"
						className="group mt-5 flex items-center justify-between gap-4 rounded-2xl bg-brand-ink p-5 text-white transition-colors hover:bg-brand-navy focus-visible:ring-2 focus-visible:ring-brand-navy focus-visible:ring-offset-2 focus-visible:outline-none"
					>
						<span>
							<span className="block font-heading text-lg uppercase">
								{t("card.buy_title", { year: yearOnSale })}
							</span>
							<span className="mt-1 block text-sm text-white/75">
								{t("card.buy_text", { year: yearOnSale })}
							</span>
						</span>
						<span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-brand-lime text-brand-ink transition-transform motion-safe:group-hover:translate-x-1">
							<ArrowRight className="size-5" aria-hidden />
						</span>
					</Link>
				)}

				{past.length > 0 && (
					<details className="group/past mt-6 rounded-2xl border bg-card">
						<summary className="flex cursor-pointer list-none items-center justify-between gap-3 rounded-2xl px-5 py-4 font-medium [&::-webkit-details-marker]:hidden">
							{t("card.previous", { count: past.length })}
							<ChevronDown
								className="size-4 text-muted-foreground transition-transform group-open/past:rotate-180"
								aria-hidden
							/>
						</summary>
						<div className="space-y-4 px-5 pb-5">
							{past.map((m) => (
								<MembershipCardDialog
									key={m.id}
									{...cardProps}
									year={m.year}
									isActive={isMembershipValid(m)}
									variant="past"
								/>
							))}
						</div>
					</details>
				)}
			</section>

			{coupons.length > 0 && (
				<section
					aria-labelledby="profile-coupons"
					className="w-full max-w-md space-y-4 md:max-w-none"
				>
					<h2
						id="profile-coupons"
						className="font-heading text-xl uppercase md:text-2xl"
					>
						{t("coupon.title")}
					</h2>
					{coupons.map((coupon) => (
						<CouponCard key={coupon.id} coupon={coupon} />
					))}
				</section>
			)}
		</>
	);
}

function CouponCard({ coupon }: { coupon: Coupon }) {
	const t = useTranslations("ProfileView");
	const format = useFormatter();
	const date = (value: Date) =>
		format.dateTime(new Date(value), {
			day: "numeric",
			month: "short",
			year: "numeric",
			timeZone: "UTC",
		});
	const expired =
		coupon.validUntil !== null && new Date(coupon.validUntil) < new Date();

	return (
		<div
			className={cn(
				"rounded-2xl border bg-card p-5",
				expired && "bg-slate-50 text-muted-foreground",
			)}
		>
			<div className="flex items-center justify-between gap-3">
				<p className="flex items-center gap-2 text-sm font-medium">
					<Ticket className="size-4" aria-hidden />
					{t("coupon.year", { year: coupon.year })}
				</p>
				{expired && (
					<span className="rounded-full bg-muted px-2 py-0.5 text-xs font-semibold">
						{t("coupon.expired")}
					</span>
				)}
			</div>
			<p
				className={cn(
					"mt-3 font-mono text-2xl font-semibold tracking-wider",
					expired ? "line-through decoration-1" : "text-foreground",
				)}
			>
				{coupon.code}
			</p>
			{coupon.validFrom && coupon.validUntil && (
				<p className="mt-1 text-sm text-muted-foreground">
					{t("coupon.valid", {
						from: date(coupon.validFrom),
						until: date(coupon.validUntil),
					})}
				</p>
			)}
			{!expired && (
				<CopyButton
					value={coupon.code}
					label={t("coupon.copy")}
					copiedLabel={t("coupon.copied")}
					className="mt-4 h-10 w-full text-sm"
				/>
			)}
		</div>
	);
}
