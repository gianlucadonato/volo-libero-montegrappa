import { ArrowRight, BadgeCheck } from "lucide-react";
import Link from "next/link";
import { getFormatter, getTranslations } from "next-intl/server";
import getUserDetails from "@/actions/getUserDetails";
import { highlightOnDark } from "@/components/Highlight";
import PageBanner from "@/components/PageBanner";
import ProfileView from "@/components/ProfileView";
import { constructMetadata, siteConfig } from "@/config/site";
import { italianYear } from "@/lib/admin-users";
import {
	membershipSalesOpen,
	membershipYearOnSale,
} from "@/lib/membership-sale";
import { isMembershipValid } from "@/lib/membership-year";
import { couponDeadlines } from "@/store/coupons";

export const metadata = constructMetadata({
	title: `Profilo - ${siteConfig.name}`,
	description: "Pagina profilo",
});

export default async function ProfilePage() {
	const t = await getTranslations("ProfileView");
	const format = await getFormatter();
	const user = await getUserDetails();
	if (!user) return null;

	const yearOnSale = membershipYearOnSale();
	const salesOpen = membershipSalesOpen();

	// Club cards only: 2025 sold the Flycard as a membership row of its own.
	const cards = user.memberships.filter((m) => m.type !== "FLYCARD");
	const firstYear = cards.length ? Math.min(...cards.map((m) => m.year)) : null;
	const active = cards
		.filter((m) => isMembershipValid(m))
		.sort((a, b) => b.year - a.year)[0];
	// Offer the year on sale only to who does not hold it yet, and only while
	// it can actually be bought.
	const canBuy = salesOpen && !cards.some((m) => m.year === yearOnSale);
	// The newest season the card selector offers: the one on sale while it can
	// be bought, otherwise the current year.
	const latestYear = salesOpen ? yearOnSale : italianYear(new Date());
	// To say why a card came without a coupon: joined after they expired.
	const deadlines = await couponDeadlines(cards.map((m) => m.year));

	return (
		<>
			<PageBanner
				compact
				image="/banners/profile.webp"
				title={
					<>
						{user.firstName} {highlightOnDark(user.lastName)}
					</>
				}
				subtitle={
					firstYear
						? t("hero.member_since", {
								year: firstYear,
								number: user.memberId,
							})
						: t("hero.registered_since", {
								date: format.dateTime(user.createdAt, {
									day: "numeric",
									month: "long",
									year: "numeric",
								}),
							})
				}
			>
				{active ? (
					<span className="inline-flex h-10 items-center gap-2 self-start rounded-full bg-brand-lime px-4 text-sm font-semibold text-brand-ink">
						<BadgeCheck className="size-4" aria-hidden />
						{t("hero.active", { year: active.year })}
					</span>
				) : (
					<span className="inline-flex h-10 items-center self-start rounded-full border border-white/40 px-4 text-sm font-medium text-white/85">
						{t("hero.no_active")}
					</span>
				)}
				{canBuy && (
					<Link
						href="/membership"
						className="inline-flex h-10 items-center gap-2 self-start rounded-full border border-white/60 px-5 text-sm font-semibold text-white uppercase transition-colors hover:bg-white hover:text-brand-ink focus-visible:ring-2 focus-visible:ring-brand-lime focus-visible:ring-offset-2 focus-visible:ring-offset-brand-ink focus-visible:outline-none"
					>
						{firstYear
							? t("hero.renew", { year: yearOnSale })
							: t("hero.join", { year: yearOnSale })}
						<ArrowRight className="size-4" aria-hidden />
					</Link>
				)}
			</PageBanner>
			<ProfileView
				user={user}
				yearOnSale={yearOnSale}
				canBuy={canBuy}
				latestYear={latestYear}
				signupYear={italianYear(user.createdAt)}
				couponDeadlines={deadlines}
				firstYear={firstYear}
			/>
		</>
	);
}
