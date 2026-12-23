import {
	ArrowRight,
	CalendarClock,
	Check,
	CircleCheck,
	type LucideIcon,
} from "lucide-react";
import Link from "next/link";
import { getTranslations } from "next-intl/server";
import type { ReactNode } from "react";
import BankTransferDialog from "@/components/membership/BankTransferDialog";
import PurchaseButton from "@/components/PurchaseButton";
import { withCallbackUrl } from "@/helpers/authRedirect";
import type { OnboardingStatus } from "@/helpers/onboarding";

const linkButton =
	"inline-flex h-12 w-full items-center justify-center gap-2 rounded-full bg-brand-lime px-6 font-bold text-brand-ink transition-colors hover:bg-white focus-visible:ring-4 focus-visible:ring-brand-lime/50 focus-visible:outline-none";

/**
 * What the membership costs, what comes with it and how to buy it. Someone
 * who can't buy (sales closed, already a member) reads why instead of
 * finding disabled buttons.
 */
export default async function MembershipOffer({
	isUser,
	isMember,
	year,
	salesOpen,
	price,
	couponsOver,
	onboarding,
	resumeCheckout,
}: {
	isUser: boolean;
	/** Already holds a membership for `year`. */
	isMember: boolean;
	/** The membership year on sale. */
	year: number;
	/** `MEMBERSHIP_SALES_OPEN`: without it, the page informs but sells nothing. */
	salesOpen: boolean;
	/** Formatted with its currency; null when Stripe could not give it. */
	price: string | null;
	/** Past their last valid day, Flycard coupons are no longer handed out. */
	couponsOver: boolean;
	/** The logged-in user's signup step; ignored for visitors. */
	onboarding: OnboardingStatus;
	/** Back from an onboarding step started by the purchase button. */
	resumeCheckout: boolean;
}) {
	const t = await getTranslations("MembershipPage.offer");
	const included = [
		t("includes.club", { year }),
		...(couponsOver ? [] : [t("includes.flycard", { year })]),
		t("includes.card"),
		t("includes.weather"),
		t("includes.live_map"),
		t("includes.events"),
	];

	return (
		<section className="overflow-hidden rounded-3xl bg-brand-ink text-white shadow-xl">
			<div className="p-6 md:p-8">
				<h2 className="text-sm font-semibold tracking-[0.18em] text-brand-lime uppercase">
					{t("title", { year })}
				</h2>
				{price && (
					<p className="mt-3 flex items-baseline gap-2">
						<span className="font-heading text-6xl">{price}</span>
						<span className="text-white/70">{t("per_year")}</span>
					</p>
				)}

				<div className="mt-6">
					{isMember ? (
						<>
							<Notice icon={CircleCheck} title={t("member_title", { year })}>
								{t("member_description")}
							</Notice>
							<Link href="/profile" className={linkButton}>
								{t("view_card")}
								<ArrowRight className="size-5" aria-hidden="true" />
							</Link>
						</>
					) : salesOpen ? (
						<div className="space-y-3">
							<PurchaseButton
								isUser={isUser}
								onboarding={onboarding}
								autoStart={resumeCheckout}
							/>
							<BankTransferDialog year={year} price={price} />
						</div>
					) : (
						<>
							<Notice icon={CalendarClock} title={t("closed_title")}>
								{t("closed_description", { year })}
							</Notice>
							{!isUser && (
								<Link
									href={withCallbackUrl("/signup", "/membership")}
									className={linkButton}
								>
									{t("create_account")}
									<ArrowRight className="size-5" aria-hidden="true" />
								</Link>
							)}
						</>
					)}
				</div>

				<p className="mt-8 border-t border-white/15 pt-6 text-sm font-semibold text-white/70">
					{t("includes_title")}
				</p>
				<ul className="mt-3 space-y-2.5">
					{included.map((item) => (
						<li key={item} className="flex gap-3">
							<Check
								className="mt-0.5 size-5 shrink-0 text-brand-lime"
								aria-hidden="true"
							/>
							{item}
						</li>
					))}
				</ul>
			</div>
		</section>
	);
}

function Notice({
	icon: Icon,
	title,
	children,
}: {
	icon: LucideIcon;
	title: string;
	children: ReactNode;
}) {
	return (
		<div className="mb-4 flex gap-3 rounded-2xl bg-white/10 p-4 last:mb-0">
			<Icon
				className="mt-0.5 size-5 shrink-0 text-brand-lime"
				aria-hidden="true"
			/>
			<div>
				<p className="font-semibold">{title}</p>
				<p className="mt-1 text-sm text-white/80">{children}</p>
			</div>
		</div>
	);
}
