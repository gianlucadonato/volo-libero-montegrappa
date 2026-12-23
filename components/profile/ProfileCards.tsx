"use client";

import { ArrowRight, BadgeCheck, Ticket, TicketX } from "lucide-react";
import Link from "next/link";
import { useFormatter, useTranslations } from "next-intl";
import { useId, useState } from "react";
import CopyButton from "@/components/CopyButton";
import MembershipCardDialog from "@/components/membership/MembershipCardDialog";
import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from "@/components/ui/select";
import { couponNotice, isCouponOver } from "@/lib/flycard-coupon";
import { isMembershipValid, profileCardYears } from "@/lib/membership-year";
import { cn } from "@/lib/utils";
import type { Coupon, UserMembership } from "@/prisma/generated/client";

type Membership = UserMembership & { coupon: Coupon | null };
type CardState = "active" | "expired" | "on_sale" | "none";

/**
 * The membership column of the profile: one card per season, picked from a
 * dropdown that stays the same size however many seasons pile up, and under
 * it what came with that card (its Flycard coupon, or the Flycard included in
 * 2025).
 *
 * The seasons run from `latestYear` (the year on sale while sales are open,
 * otherwise the current year) back to the year the user signed up, with no
 * gaps: a year without a card says so. While the year on sale can be bought,
 * its slot is the call to buy it.
 */
export function ProfileCards({
	userId,
	firstName,
	lastName,
	memberId,
	firstYear,
	memberships,
	yearOnSale,
	canBuy,
	latestYear,
	signupYear,
	couponDeadlines,
}: {
	userId: string;
	firstName: string;
	lastName: string;
	memberId: number;
	firstYear: number | null;
	memberships: Membership[];
	yearOnSale: number;
	canBuy: boolean;
	latestYear: number;
	signupYear: number;
	couponDeadlines: Record<number, Date | null>;
}) {
	const t = useTranslations("ProfileView");
	const titleId = useId();

	// 2025 also sold the Flycard as a membership row of its own (`FLYCARD`):
	// it is not a card, but it says the Flycard was included that year.
	const clubByYear = new Map(
		memberships.filter((m) => m.type === "CLUB").map((m) => [m.year, m]),
	);
	const flycardYears = new Set(
		memberships.filter((m) => m.type === "FLYCARD").map((m) => m.year),
	);

	const years = profileCardYears({
		latestYear,
		signupYear,
		heldYears: [...clubByYear.keys()],
	});
	const [selected, setSelected] = useState(years[0]);

	const stateOf = (year: number): CardState => {
		const membership = clubByYear.get(year);
		if (!membership) {
			return canBuy && year === yearOnSale ? "on_sale" : "none";
		}
		return isMembershipValid(membership) ? "active" : "expired";
	};

	const membership = clubByYear.get(selected);
	const valid = membership ? isMembershipValid(membership) : false;
	// NEXT_PUBLIC_* is inlined into the browser bundle at build time (see CLAUDE.md).
	// Each card's QR carries its year, so scanning an old card says it expired.
	const verifyUrl = `${process.env.NEXT_PUBLIC_APP_URL ?? ""}/verify/${userId}?year=${selected}`;

	return (
		<section aria-labelledby={titleId}>
			{/* One row: the picker shows only the year, so it fits beside the title
			    even in the narrow desktop column and on phones. */}
			<div className="flex items-center justify-between gap-3">
				<h2
					id={titleId}
					className="font-heading text-2xl uppercase md:text-3xl lg:text-2xl"
				>
					<span className="highlight">{t("card.title")}</span>
				</h2>
				{years.length > 1 && (
					<Select
						value={String(selected)}
						onValueChange={(value) => setSelected(Number(value))}
					>
						<SelectTrigger
							aria-label={t("card.years")}
							className="h-10! shrink-0 rounded-full px-3.5 font-semibold"
						>
							<SelectValue>
								<span className="tabular-nums">{selected}</span>
							</SelectValue>
						</SelectTrigger>
						<SelectContent position="popper" align="end">
							{years.map((year) => (
								<SelectItem key={year} value={String(year)}>
									<span className="tabular-nums">{year}</span>
									<span className="text-muted-foreground">
										· {t(`card.state.${stateOf(year)}`)}
									</span>
								</SelectItem>
							))}
						</SelectContent>
					</Select>
				)}
			</div>

			{/* Tablets have the whole width: card and coupon side by side. */}
			<div className="mt-6 grid max-w-md gap-6 md:max-w-none md:grid-cols-2 md:items-start lg:grid-cols-1">
				<div>
					{membership ? (
						<>
							<MembershipCardDialog
								firstName={firstName}
								lastName={lastName}
								memberId={memberId}
								sinceYear={firstYear ?? membership.year}
								year={membership.year}
								isActive={valid}
								verifyUrl={verifyUrl}
								variant={valid ? "current" : "past"}
							/>
							<p className="mt-3 text-sm text-muted-foreground">
								{t("card.hint")}
							</p>
						</>
					) : (
						// No card for the year: an empty, dashed slot rather than a dark
						// card, so it reads as missing. While the year can be bought,
						// the button is the one strong element in it.
						<div className="flex aspect-[1.6/1] w-full flex-col items-center justify-center gap-3 rounded-2xl border-2 border-dashed border-muted-foreground/25 bg-slate-50 p-6 text-center">
							<p className="font-heading text-4xl text-muted-foreground/40">
								{selected}
							</p>
							<p className="max-w-xs text-sm whitespace-pre-line text-muted-foreground">
								{canBuy && selected === yearOnSale
									? t("card.missing_on_sale", { year: selected })
									: t("card.none_year", { year: selected })}
							</p>
							{canBuy && selected === yearOnSale && (
								<Link
									href="/membership"
									className="group mt-1 inline-flex h-11 items-center gap-2 rounded-full bg-brand-ink px-6 text-sm font-semibold text-white transition-colors hover:bg-brand-navy focus-visible:ring-2 focus-visible:ring-brand-navy focus-visible:ring-offset-2 focus-visible:outline-none"
								>
									{firstYear
										? t("card.renew_cta", { year: selected })
										: t("card.join_cta", { year: selected })}
									<ArrowRight
										className="size-4 transition-transform motion-safe:group-hover:translate-x-0.5"
										aria-hidden
									/>
								</Link>
							)}
						</div>
					)}
				</div>

				{membership?.coupon ? (
					<CouponCard coupon={membership.coupon} />
				) : membership && flycardYears.has(selected) ? (
					<div className="rounded-2xl border bg-card p-5">
						<p className="flex items-center gap-2 font-semibold">
							<BadgeCheck className="size-5 text-emerald-700" aria-hidden />
							{t("flycard.included", { year: selected })}
						</p>
						<p className="mt-1 text-sm text-muted-foreground">
							{t("flycard.included_text", { year: selected })}
						</p>
					</div>
				) : membership ? (
					<MissingCoupon
						year={selected}
						deadline={couponDeadlines[selected] ?? null}
						joinedAt={membership.validFrom ?? membership.createdAt}
						current={valid}
					/>
				) : null}
			</div>
		</section>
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
	// The last valid day counts in full (`lib/flycard-coupon.ts`).
	const expired = isCouponOver(coupon.validUntil);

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

/**
 * A card without a coupon. Joined after that year's coupons expired: say so,
 * for good. Otherwise the codes ran out and the club sends one by hand, which
 * is only worth saying while the card is current.
 */
function MissingCoupon({
	year,
	deadline,
	joinedAt,
	current,
}: {
	year: number;
	deadline: Date | null;
	joinedAt: Date;
	current: boolean;
}) {
	const t = useTranslations("FlycardCoupon");
	const format = useFormatter();
	const notice = couponNotice(deadline, joinedAt);
	if (notice.kind === "pending" && !current) return null;

	return (
		<div className="rounded-2xl border border-dashed border-muted-foreground/25 bg-slate-50 p-5">
			<p className="flex items-center gap-2 text-sm font-medium">
				<TicketX className="size-4 text-muted-foreground" aria-hidden />
				{notice.kind === "too_late"
					? t("too_late_title", { year })
					: t("pending_title", { year })}
			</p>
			<p className="mt-2 text-sm text-muted-foreground">
				{notice.kind === "too_late"
					? t("too_late", {
							year,
							date: format.dateTime(notice.until, {
								day: "numeric",
								month: "long",
								year: "numeric",
								timeZone: "Europe/Rome",
							}),
						})
					: t("pending", { year })}
			</p>
		</div>
	);
}
