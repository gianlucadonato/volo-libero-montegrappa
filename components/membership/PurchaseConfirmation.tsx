import {
	ArrowRight,
	CircleCheck,
	Clock,
	ExternalLink,
	Info,
	type LucideIcon,
	Send,
	Ticket,
} from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { getFormatter, getTranslations } from "next-intl/server";
import type { ReactNode } from "react";
import CopyButton from "@/components/CopyButton";
import { highlightOnDark } from "@/components/Highlight";
import type { CouponNotice } from "@/lib/flycard-coupon";

const FLYCARD_SHOP_URL =
	"https://flycard.vivereilgrappa.it/sale/flycard-details";
const TELEGRAM_GROUP_URL = "https://t.me/+bwfBbW2X0LthNDY0";

export type Purchase = {
	/** The membership year paid for. */
	year: number;
	/** Paid again while already a member: the club refunds this payment. */
	alreadyMember: boolean;
	/** Null when there is no coupon: `couponNotice` says why. */
	couponCode: string | null;
	couponNotice: CouponNotice | null;
};

/**
 * What a member reads after paying: the outcome, their Flycard code and the
 * way into the Telegram group. Without `purchase` the payment is still being
 * processed (a delayed method, granted later by the webhook).
 */
export default async function PurchaseConfirmation({
	purchase,
}: {
	purchase: Purchase | null;
}) {
	const t = await getTranslations("PurchaseConfirmation");

	return (
		<div className="bg-slate-50">
			{!purchase ? (
				<Outcome
					icon={Clock}
					title={t("pending_title")}
					description={t("pending_description")}
				/>
			) : purchase.alreadyMember ? (
				<Outcome
					icon={Info}
					title={t("already_member_title")}
					description={t("already_member_description", { year: purchase.year })}
				>
					<ViewCardLink label={t("view_card")} />
				</Outcome>
			) : (
				<Outcome
					icon={CircleCheck}
					title={t.rich("title", { hl: highlightOnDark })}
					description={t("description", { year: purchase.year })}
				>
					<ViewCardLink label={t("view_card")} />
				</Outcome>
			)}

			<div className="mx-auto max-w-3xl space-y-6 px-4 py-12 md:py-16">
				{purchase && <Coupon {...purchase} />}

				<section className="flex items-center justify-between gap-8 rounded-3xl border bg-card p-6 shadow-sm md:p-8">
					<div>
						<h2 className="font-heading text-2xl uppercase">
							{t("telegram.title")}
						</h2>
						<p className="mt-2 text-muted-foreground">
							{t("telegram.description")}
						</p>
						<a
							href={TELEGRAM_GROUP_URL}
							target="_blank"
							rel="noopener noreferrer"
							className="mt-5 inline-flex h-12 items-center justify-center gap-2 rounded-full bg-brand-navy px-6 font-bold text-white transition-colors hover:bg-brand-ink focus-visible:ring-4 focus-visible:ring-brand-navy/40 focus-visible:outline-none"
						>
							<Send className="size-5" aria-hidden="true" />
							{t("telegram.join")}
						</a>
					</div>
					{/* For joining with the phone while reading on a computer. */}
					<Image
						src="/telegram_qrcode.jpeg"
						alt={t("telegram.qr_alt")}
						width={150}
						height={150}
						className="hidden shrink-0 rounded-2xl border md:block"
					/>
				</section>
			</div>
		</div>
	);
}

function Outcome({
	icon: Icon,
	title,
	description,
	children,
}: {
	icon: LucideIcon;
	title: ReactNode;
	description: string;
	children?: ReactNode;
}) {
	return (
		<section className="relative isolate overflow-hidden bg-brand-ink text-white">
			<Image
				src="/foto_di_gruppo_1.webp"
				alt=""
				fill
				priority
				sizes="100vw"
				className="-z-20 object-cover object-top"
			/>
			<div className="absolute inset-0 -z-10 bg-brand-ink/80" />
			<div className="mx-auto flex max-w-3xl flex-col items-center px-4 py-16 text-center md:py-24">
				<Icon className="size-16 text-brand-lime" aria-hidden="true" />
				<h1 className="mt-6 font-heading text-4xl uppercase md:text-6xl">
					{title}
				</h1>
				<p className="mt-5 max-w-xl text-lg text-white/85">{description}</p>
				{children}
			</div>
		</section>
	);
}

function ViewCardLink({ label }: { label: string }) {
	return (
		<Link
			href="/profile"
			className="mt-8 inline-flex h-12 items-center justify-center gap-2 rounded-full bg-brand-lime px-7 font-bold text-brand-ink transition-colors hover:bg-white focus-visible:ring-4 focus-visible:ring-brand-lime/50 focus-visible:outline-none"
		>
			{label}
			<ArrowRight className="size-5" aria-hidden="true" />
		</Link>
	);
}

async function Coupon({ year, couponCode, couponNotice }: Purchase) {
	const t = await getTranslations("PurchaseConfirmation.coupon");
	const tCoupon = await getTranslations("FlycardCoupon");
	const format = await getFormatter();

	if (!couponCode) {
		const tooLate = couponNotice?.kind === "too_late" ? couponNotice : null;
		return (
			<section className="rounded-3xl border bg-card p-6 shadow-sm md:p-8">
				<h2 className="text-lg font-bold">
					{tCoupon(tooLate ? "too_late_title" : "pending_title", { year })}
				</h2>
				<p className="mt-2 text-muted-foreground">
					{tooLate
						? tCoupon("too_late", {
								year,
								date: format.dateTime(tooLate.until, {
									day: "numeric",
									month: "long",
									year: "numeric",
									timeZone: "Europe/Rome",
								}),
							})
						: tCoupon("pending", { year })}
				</p>
			</section>
		);
	}

	return (
		<section className="rounded-3xl border border-brand-lime/60 bg-brand-lime/10 p-6 md:p-8">
			<h2 className="flex items-center gap-3 font-heading text-2xl text-brand-ink uppercase">
				<Ticket
					className="size-6 shrink-0 text-brand-navy"
					aria-hidden="true"
				/>
				{t("title", { year })}
			</h2>
			<p className="mt-2">{t("description")}</p>
			<p className="mt-5 rounded-2xl border-2 border-dashed border-brand-navy/30 bg-white px-4 py-5 text-center font-mono text-2xl font-bold tracking-wider break-all text-brand-ink md:text-3xl">
				{couponCode}
			</p>
			<div className="mt-4 flex flex-col gap-3 sm:flex-row">
				<CopyButton
					value={couponCode}
					label={t("copy")}
					copiedLabel={t("copied")}
					className="bg-white"
				/>
				<a
					href={FLYCARD_SHOP_URL}
					target="_blank"
					rel="noopener noreferrer"
					className="inline-flex h-12 items-center justify-center gap-2 rounded-full bg-brand-navy px-6 font-bold text-white transition-colors hover:bg-brand-ink focus-visible:ring-4 focus-visible:ring-brand-navy/40 focus-visible:outline-none"
				>
					{t("buy")}
					<ExternalLink className="size-5" aria-hidden="true" />
				</a>
			</div>
			<p className="mt-4 text-sm text-muted-foreground">{t("saved")}</p>
		</section>
	);
}
