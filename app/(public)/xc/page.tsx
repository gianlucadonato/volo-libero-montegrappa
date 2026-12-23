import { ArrowRight, Check, FileText } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { getTranslations } from "next-intl/server";
import type { CSSProperties, ReactNode } from "react";
import { highlight, highlightOnDark } from "@/components/Highlight";
import PageBanner from "@/components/PageBanner";
import EnrollXcEditionButton from "@/components/xc/EnrollXcEditionButton";
import { pageMetadata } from "@/lib/page-metadata";
import { xcSeasonYear } from "@/lib/xc-season";
import FAQ from "./FAQ";

export async function generateMetadata() {
	return pageMetadata("xc", { path: "/xc", image: "xc" });
}

const REGULATIONS_URL = "/docs/REGOLAMENTO%20v.1.4.pdf";

const LEVELS = [
	{ key: "basic", medal: "/xc/bronze-medal.PNG", color: "#CD7F32" },
	{ key: "intermediate", medal: "/xc/silver-medal.PNG", color: "#A8A9AD" },
	{ key: "advanced", medal: "/xc/gold-medal.PNG", color: "#D4AF37" },
] as const;

const OBJECTIVES = [0, 1, 2] as const;

const ENROLL_CLASS = "h-12 rounded-full px-7";

export default async function XcMontegrappaPage() {
	const t = await getTranslations("XcMontegrappaPage");

	const rich = {
		strong: (chunks: ReactNode) => (
			<strong className="font-semibold text-foreground">{chunks}</strong>
		),
		// The messages separate paragraphs with <br>: give them some air.
		br: () => <span className="block h-4" />,
	};

	return (
		<>
			<PageBanner
				title={t.rich("banner.title", { hl: highlightOnDark })}
				subtitle={t("banner.subtitle")}
				image="/background/panettone.jpg"
			>
				<EnrollXcEditionButton className={ENROLL_CLASS} />
				<a
					href={REGULATIONS_URL}
					target="_blank"
					rel="noopener noreferrer"
					className="inline-flex h-12 items-center justify-center gap-2 rounded-full border border-white/60 px-7 font-semibold text-white uppercase transition-colors hover:bg-white hover:text-brand-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-lime focus-visible:ring-offset-2 focus-visible:ring-offset-brand-ink"
				>
					<FileText className="size-4" aria-hidden />
					{t("howItWorks.readRegulations")}
				</a>
			</PageBanner>

			{/* What it is, and what it is for */}
			<section className="mx-auto grid max-w-6xl gap-10 px-4 py-16 md:py-24 lg:grid-cols-[1.15fr_1fr] lg:gap-16">
				<p className="text-lg leading-relaxed text-muted-foreground">
					{t.rich("intro", { ...rich, year: xcSeasonYear() })}
				</p>

				<div className="rounded-3xl bg-slate-50 p-8">
					<h2 className="font-heading text-2xl uppercase">
						{highlight(t("objectives.title"))}
					</h2>
					<p className="mt-5 font-medium">{t("objectives.lead")}</p>
					<ul className="mt-4 space-y-4">
						{OBJECTIVES.map((i) => (
							<li key={i} className="flex gap-3 text-muted-foreground">
								<span className="mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full bg-brand-lime text-brand-ink">
									<Check className="size-3.5" strokeWidth={3} aria-hidden />
								</span>
								<span className="leading-relaxed">
									{t(`objectives.items.${i}`)}
								</span>
							</li>
						))}
					</ul>
				</div>
			</section>

			{/* The three levels */}
			<section className="bg-slate-50 py-16 md:py-24">
				<div className="mx-auto max-w-6xl px-4">
					<div className="mx-auto max-w-2xl text-center">
						<h2 className="font-heading text-2xl uppercase sm:text-3xl md:text-4xl">
							{t.rich("categoryCards.title", { hl: highlight })}
						</h2>
						<p className="mt-4 text-lg text-muted-foreground">
							{t("categoryCards.subtitle")}
						</p>
					</div>

					<ul className="mt-12 grid gap-6 md:grid-cols-3">
						{LEVELS.map(({ key, medal, color }) => (
							<li key={key}>
								<Link
									href={`/xc/${key}`}
									style={{ "--medal": color } as CSSProperties}
									className="group relative flex h-full flex-col overflow-hidden rounded-3xl border bg-card p-8 text-center shadow-sm transition duration-200 hover:border-(--medal) hover:shadow-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-navy focus-visible:ring-offset-2 motion-safe:hover:-translate-y-1"
								>
									<span
										aria-hidden
										className="absolute inset-x-0 top-0 h-1.5 bg-(--medal)"
									/>
									<Image
										src={medal}
										alt=""
										width={112}
										height={112}
										className="mx-auto size-28 rounded-full transition-transform duration-300 motion-safe:group-hover:scale-105"
									/>
									<h3 className="mt-6 font-heading text-xl uppercase">
										{t(`levels.${key}.title`)}
									</h3>
									<p className="mt-3 font-medium">
										{t(`levels.${key}.description`)}
									</p>
									<p className="mt-2 text-sm leading-relaxed text-muted-foreground">
										{t(`levels.${key}.details`)}
									</p>
									<span className="mt-auto inline-flex items-center justify-center gap-1.5 pt-6 font-semibold text-brand-navy">
										{t("levels.viewTasks")}
										<ArrowRight
											className="size-4 transition-transform motion-safe:group-hover:translate-x-1"
											aria-hidden
										/>
									</span>
								</Link>
							</li>
						))}
					</ul>
				</div>
			</section>

			{/* How it works */}
			<section className="mx-auto grid max-w-6xl gap-8 px-4 py-16 md:py-24 lg:grid-cols-[1fr_2fr] lg:gap-16">
				<div>
					<h2 className="font-heading text-2xl uppercase sm:text-3xl md:text-4xl">
						{highlight(t("howItWorks.title"))}
					</h2>
					<a
						href={REGULATIONS_URL}
						target="_blank"
						rel="noopener noreferrer"
						className="mt-8 inline-flex h-12 items-center gap-2 rounded-full border-2 border-brand-navy px-6 font-semibold text-brand-navy transition-colors hover:bg-brand-navy hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-navy focus-visible:ring-offset-2"
					>
						<FileText className="size-4" aria-hidden />
						{t("howItWorks.readRegulations")}
					</a>
				</div>
				<p className="text-lg leading-relaxed text-muted-foreground">
					{t.rich("howItWorks.description", rich)}
				</p>
			</section>

			{/* FAQ */}
			<section className="bg-slate-50 py-16 md:py-24">
				<div className="mx-auto max-w-3xl px-4">
					<h2 className="text-center font-heading text-2xl uppercase sm:text-3xl md:text-4xl">
						{highlight(t("faqTitle"))}
					</h2>
					<div className="mt-10">
						<FAQ />
					</div>
				</div>
			</section>

			{/* Closing call to action */}
			<section className="bg-brand-ink py-16 text-white md:py-20">
				<div className="mx-auto flex max-w-6xl flex-col items-center gap-8 px-4 text-center">
					<p className="font-caveat text-4xl leading-tight md:text-5xl">
						{t.rich("cta", { br: () => <br /> })}
					</p>
					<EnrollXcEditionButton className={ENROLL_CLASS} />
				</div>
			</section>
		</>
	);
}
