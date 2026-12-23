import { getFormatter, getTranslations } from "next-intl/server";
import getUserMembership from "@/actions/getUserMembership";
import { highlightOnDark } from "@/components/Highlight";
import MembershipInfo from "@/components/membership/MembershipInfo";
import MembershipOffer from "@/components/membership/MembershipOffer";
import PageBanner from "@/components/PageBanner";
import { isCouponOver } from "@/lib/flycard-coupon";
import { logger } from "@/lib/logger";
import {
	membershipSalesOpen,
	membershipYearOnSale,
} from "@/lib/membership-sale";
import { getOnboardingStatus } from "@/lib/onboarding";
import { pageMetadata } from "@/lib/page-metadata";
import { getSessionUser } from "@/lib/session";
import { type MembershipPrice, membershipPriceForDisplay } from "@/lib/stripe";
import { couponDeadline } from "@/store/coupons";

export async function generateMetadata() {
	return pageMetadata("membership", {
		path: "/membership",
		image: "membership",
	});
}

export default async function MembershipPage({
	searchParams,
}: {
	searchParams: Promise<{ checkout?: string | string[] }>;
}) {
	const t = await getTranslations("MembershipPage");
	const user = await getSessionUser();
	// Everyone may read the page. Only buying needs a verified email and a
	// complete profile: the purchase button sends the user to the missing step,
	// which comes back here with `?checkout=1` to go on to payment.
	const onboarding = user ? await getOnboardingStatus(user.id) : null;
	const { checkout } = await searchParams;
	const year = membershipYearOnSale();
	const membership = await getUserMembership({ userId: user?.id, year });
	const price = await loadPrice();
	const deadline = await couponDeadline(year);

	// Joining stays open all year, but past their last valid day the coupons
	// are no longer handed out: the offer drops them and the page says so.
	const couponsOver = isCouponOver(deadline);

	return (
		<div className="bg-slate-50">
			<PageBanner
				title={highlightOnDark(t("join_the_club"))}
				subtitle={t("join_the_club_subtext")}
				image="/banners/membership.webp"
			/>
			<div className="mx-auto grid max-w-6xl gap-12 px-4 py-12 md:py-16 lg:grid-cols-[1fr_24rem]">
				{/* First on phones, where the price should not need scrolling. */}
				<aside className="lg:order-last">
					<div className="lg:sticky lg:top-24">
						<MembershipOffer
							isUser={Boolean(user)}
							isMember={Boolean(membership)}
							year={year}
							salesOpen={membershipSalesOpen()}
							price={price && (await formatPrice(price))}
							couponsOver={couponsOver}
							onboarding={onboarding ?? "unverified"}
							resumeCheckout={Boolean(user) && checkout === "1"}
						/>
					</div>
				</aside>
				<MembershipInfo
					isUser={Boolean(user)}
					isMember={Boolean(membership)}
					year={year}
					couponDeadline={deadline}
					couponsOver={couponsOver}
				/>
			</div>
		</div>
	);
}

async function formatPrice({ unitAmount, currency }: MembershipPrice) {
	const format = await getFormatter();
	return format.number(unitAmount / 100, {
		style: "currency",
		currency: currency.toUpperCase(),
		maximumFractionDigits: unitAmount % 100 === 0 ? 0 : 2,
	});
}

/** The price comes from Stripe: if Stripe fails, the page still renders without it. */
async function loadPrice(): Promise<MembershipPrice | null> {
	try {
		const price = await membershipPriceForDisplay();
		if (!price) {
			logger.error("membership page: no active Stripe membership price");
		}
		return price;
	} catch (err) {
		logger.error({ err }, "membership page: loading the Stripe price failed");
		return null;
	}
}
