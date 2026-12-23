import {
	CalendarCheck,
	Check,
	ExternalLink,
	Globe,
	TicketPercent,
	TicketX,
} from "lucide-react";
import Link from "next/link";
import { getFormatter, getTranslations } from "next-intl/server";
import type { ReactNode } from "react";
import { highlight } from "@/components/Highlight";
import { withCallbackUrl } from "@/helpers/authRedirect";
import { italianDay } from "@/lib/flycard-coupon";
import { cn } from "@/lib/utils";

const FLYCARD_URL = "https://flycard.vivereilgrappa.it";
const CLUB_EMAIL = "info@vololiberomontegrappa.it";

const strong = (chunks: ReactNode) => <strong>{chunks}</strong>;
const inlineLink =
	"font-semibold text-brand-navy underline underline-offset-4 hover:text-brand-ink";

/** How to join, and everything there is to know about the Flycard. */
export default async function MembershipInfo({
	isUser,
	isMember,
	year,
	couponDeadline,
	couponsOver,
}: {
	isUser: boolean;
	/** Already holds a membership for `year`. */
	isMember: boolean;
	year: number;
	/** The last valid day of this year's Flycard coupons (`store/coupons.ts`). */
	couponDeadline: Date | null;
	couponsOver: boolean;
}) {
	const t = await getTranslations("MembershipPage");
	const format = await getFormatter();
	// Members' yearly Flycard runs a month longer, to 31 January: worth saying
	// only until then.
	const previousFlycardValid = italianDay(new Date()) <= `${year}-01-31`;

	const steps = [
		{
			title: t("steps.account.title"),
			done: isUser,
			text: isUser
				? t("steps.account.done")
				: t.rich("steps.account.description", {
						signup: (chunks) => (
							<Link
								href={withCallbackUrl("/signup", "/membership")}
								className={inlineLink}
							>
								{chunks}
							</Link>
						),
						login: (chunks) => (
							<Link
								href={withCallbackUrl("/login", "/membership")}
								className={inlineLink}
							>
								{chunks}
							</Link>
						),
					}),
		},
		{
			title: t("steps.pay.title"),
			done: isMember,
			text: t("steps.pay.description"),
		},
		{
			title: t("steps.card.title"),
			done: isMember,
			text: t(
				couponsOver
					? "steps.card.description_no_coupon"
					: "steps.card.description",
			),
		},
	];

	return (
		<div className="space-y-14">
			<section>
				<h2 className="font-heading text-3xl uppercase">
					{t.rich("steps.title", { hl: highlight })}
				</h2>
				<ol className="mt-8 space-y-6">
					{steps.map(({ title, text, done }, index) => (
						<li key={title} className="flex gap-4">
							<span
								className={cn(
									"flex size-10 shrink-0 items-center justify-center rounded-full font-heading text-lg",
									done
										? "bg-brand-lime text-brand-ink"
										: "bg-brand-navy text-white",
								)}
								aria-hidden="true"
							>
								{done ? (
									<Check className="size-5" strokeWidth={3} />
								) : (
									index + 1
								)}
							</span>
							<div className="pt-1.5">
								<h3 className="text-lg font-bold">
									{title}
									{done && (
										<span className="sr-only"> ({t("steps.done")})</span>
									)}
								</h3>
								<p className="mt-1 text-muted-foreground">{text}</p>
							</div>
						</li>
					))}
				</ol>
			</section>

			<section>
				<h2 className="font-heading text-3xl uppercase">
					{t.rich("flycard.title", { hl: highlight })}
				</h2>
				<p className="mt-4 text-muted-foreground">
					{t.rich("flycard.description", {
						strong,
						i: (chunks) => <i>{chunks}</i>,
					})}
				</p>
				<a
					href={FLYCARD_URL}
					target="_blank"
					rel="noopener noreferrer"
					className={`mt-3 inline-flex items-center gap-1.5 ${inlineLink}`}
				>
					{t("flycard.site")}
					<ExternalLink className="size-4" aria-hidden="true" />
				</a>

				{previousFlycardValid && (
					<div className="mt-6 flex gap-4 rounded-3xl border bg-card p-6">
						<CalendarCheck
							className="size-6 shrink-0 text-brand-navy"
							aria-hidden="true"
						/>
						<div>
							<h3 className="font-bold">
								{t("previous_flycard.title", { previousYear: year - 1 })}
							</h3>
							<p className="mt-1 text-muted-foreground">
								{t.rich("previous_flycard.description", { year, strong })}
							</p>
						</div>
					</div>
				)}

				{couponsOver && couponDeadline ? (
					<div className="mt-6 flex gap-4 rounded-3xl border bg-card p-6">
						<TicketX
							className="size-6 shrink-0 text-muted-foreground"
							aria-hidden="true"
						/>
						<div>
							<h3 className="font-bold">{t("promo.over_title", { year })}</h3>
							<p className="mt-1 text-muted-foreground">
								{t("promo.over_description", {
									year,
									date: format.dateTime(couponDeadline, {
										day: "numeric",
										month: "long",
										year: "numeric",
										timeZone: "Europe/Rome",
									}),
								})}
							</p>
						</div>
					</div>
				) : (
					<div className="mt-6 rounded-3xl border border-brand-lime/60 bg-brand-lime/10 p-6 md:p-8">
						<h3 className="flex items-center gap-3 text-xl font-bold text-brand-ink">
							<TicketPercent
								className="size-6 shrink-0 text-brand-navy"
								aria-hidden="true"
							/>
							{t("promo.title")}
						</h3>
						<p className="mt-3">{t.rich("promo.description", { strong })}</p>
						<ul className="mt-4 list-disc space-y-2 pl-5 marker:text-brand-navy">
							<li>{t.rich("promo.when", { strong })}</li>
							<li>{t("promo.where")}</li>
							<li>{t("promo.personal")}</li>
							<li>{t("promo.advance")}</li>
						</ul>
						<a
							href={`${FLYCARD_URL}/rules`}
							target="_blank"
							rel="noopener noreferrer"
							className={`mt-5 inline-flex items-center gap-1.5 ${inlineLink}`}
						>
							{t("promo.rules")}
							<ExternalLink className="size-4 shrink-0" aria-hidden="true" />
						</a>
					</div>
				)}
			</section>

			<section className="flex gap-4 rounded-3xl border bg-card p-6 md:p-8">
				<Globe
					className="mt-0.5 size-6 shrink-0 text-brand-navy"
					aria-hidden="true"
				/>
				<div className="min-w-0">
					<h2 className="text-lg font-bold">{t("foreign.title")}</h2>
					<p className="mt-1 break-words text-muted-foreground">
						{t.rich("foreign.description", {
							email: () => (
								<a href={`mailto:${CLUB_EMAIL}`} className={inlineLink}>
									{CLUB_EMAIL}
								</a>
							),
						})}
					</p>
				</div>
			</section>
		</div>
	);
}
