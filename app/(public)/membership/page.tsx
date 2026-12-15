import { getTranslations } from "next-intl/server";
import getUserMembership from "@/actions/getUserMembership";
import PurchaseMembershipCard from "@/components/PurchaseMembershipCard";
import { constructMetadata, siteConfig } from "@/config/site";
import { logger } from "@/lib/logger";
import {
	membershipSalesOpen,
	membershipYearOnSale,
} from "@/lib/membership-sale";
import { requireOnboardedUser } from "@/lib/onboarding";
import { getSessionUser } from "@/lib/session";
import { type MembershipPrice, membershipPriceForDisplay } from "@/lib/stripe";
import { couponDeadline } from "@/store/coupons";

export const metadata = constructMetadata({
	title: `Membership - ${siteConfig.name}`,
	description: "Diventa socio o rinnova la tua iscrizione al club.",
});

export default async function MembershipPage() {
	const t = await getTranslations("MembershipPage");
	const user = await getSessionUser();
	// Visitors still see the offer and are asked to sign up. A logged-in user
	// can only buy with a verified email and a complete profile, so finish
	// those first and come back here.
	if (user) await requireOnboardedUser("/membership");
	const year = membershipYearOnSale();
	const membership = await getUserMembership({ userId: user?.id, year });
	const price = await loadPrice();
	const deadline = await couponDeadline(year);

	return (
		<div>
			<div className="mb-12 font-mono">
				<div className="overflow-hidden">
					<div className="flex h-[20vh] flex-col bg-slate-50 bg-[url('/bg-montegrappa.webp')] bg-cover bg-left">
						<div
							style={{ backgroundColor: "rgba(0,0,0,0.5)" }}
							className="flex h-full flex-col items-center justify-center px-2"
						>
							<h1 className="text-2xl font-bold text-white">
								{t("join_the_club")}
							</h1>
							<h3 className="pt-2 text-center text-sm text-white">
								{t("join_the_club_subtext")}
							</h3>
						</div>
					</div>
				</div>
				<div className="container mx-auto mt-10">
					<PurchaseMembershipCard
						user={user}
						membership={membership}
						year={year}
						salesOpen={membershipSalesOpen()}
						price={price}
						couponDeadline={deadline}
					/>
				</div>
			</div>
		</div>
	);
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
