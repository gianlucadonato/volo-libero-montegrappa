import { ArrowRight, Lock, MapIcon, Table2 } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { highlightOnDark } from "@/components/Highlight";
import PageBanner from "@/components/PageBanner";
import { constructMetadata, siteConfig } from "@/config/site";
import { getSessionUser } from "@/lib/session";

export const metadata = constructMetadata({
	title: `Meteo - ${siteConfig.name}`,
	description:
		"Previsioni meteo per l'area del Montegrappa: mappe orarie navigabili e tabelle di previsione per i sei decolli.",
});

// Only the session is read, and just to label the cards: the hub itself holds
// no forecast data, so it can be rendered statically per request.
export const dynamic = "force-dynamic";

type MeteoSection = {
	href: string;
	icon: typeof MapIcon;
	image: string;
	title: string;
	description: string;
	cta: string;
};

export default async function MeteoPage() {
	const [user, t] = await Promise.all([
		getSessionUser(),
		getTranslations("MeteoPage"),
	]);

	const sections: MeteoSection[] = [
		{
			href: "/meteo/maps",
			icon: MapIcon,
			image: "/home/home3.jpg",
			title: t("maps_card_title"),
			description: t("maps_card_description"),
			cta: t("maps_card_cta"),
		},
		{
			href: "/meteo/tables",
			icon: Table2,
			image: "/tappeti_takeoff.jpg",
			title: t("tables_card_title"),
			description: t("tables_card_description"),
			cta: t("tables_card_cta"),
		},
	];

	return (
		<div>
			<PageBanner
				title={highlightOnDark(t("header_title"))}
				subtitle={t("header_description")}
				image="/banners/weather.webp"
			/>

			<section className="mx-auto max-w-6xl px-4 py-16 md:py-24">
				<div className="grid gap-6 md:grid-cols-2">
					{sections.map((section) => (
						<MeteoSectionCard
							key={section.href}
							section={section}
							// The cards themselves stay public so the hub can advertise what
							// the club offers; the gate lives on the two pages behind them.
							// This only labels them, so a visitor knows before clicking.
							locked={!user}
							lockedLabel={t("members_only")}
						/>
					))}
				</div>

				<div className="mt-12 flex flex-col items-center gap-3 text-center sm:flex-row sm:justify-center">
					<p className="text-sm font-semibold tracking-[0.18em] text-muted-foreground uppercase">
						{t("partner")}
					</p>
					<Link
						href="https://www.elmeteo.it"
						target="_blank"
						rel="noopener noreferrer"
						aria-label="ElMeteo.it"
						className="rounded-md opacity-80 transition-opacity hover:opacity-100 focus-visible:ring-2 focus-visible:ring-brand-navy focus-visible:ring-offset-4 focus-visible:outline-none"
					>
						<Image
							src="/elmeteo.webp"
							alt="ElMeteo.it"
							width={174}
							height={54}
						/>
					</Link>
				</div>
			</section>
		</div>
	);
}

function MeteoSectionCard({
	section,
	locked,
	lockedLabel,
}: {
	section: MeteoSection;
	locked: boolean;
	lockedLabel: string;
}) {
	const Icon = section.icon;

	return (
		<Link
			href={section.href}
			className="group relative isolate flex min-h-96 flex-col justify-between overflow-hidden rounded-3xl bg-brand-ink p-6 text-white transition-shadow hover:shadow-xl focus-visible:ring-4 focus-visible:ring-brand-navy/40 focus-visible:outline-none md:p-8"
		>
			<Image
				src={section.image}
				alt=""
				fill
				sizes="(max-width: 768px) 100vw, 50vw"
				className="-z-20 object-cover transition-transform duration-500 motion-safe:group-hover:scale-105"
			/>
			<div className="absolute inset-0 -z-10 bg-linear-to-t from-brand-ink via-brand-ink/70 to-brand-ink/20" />

			<div className="flex items-start justify-between gap-4">
				<span className="flex size-12 items-center justify-center rounded-2xl bg-white/15 backdrop-blur-sm">
					<Icon className="size-6" aria-hidden="true" />
				</span>
				{locked && (
					<span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1.5 text-xs font-semibold backdrop-blur-sm">
						<Lock className="size-3.5" aria-hidden="true" />
						{lockedLabel}
					</span>
				)}
			</div>

			<div className="mt-16">
				<h2 className="font-heading text-3xl uppercase md:text-4xl">
					{section.title}
				</h2>
				<p className="mt-3 max-w-md leading-relaxed text-white/85">
					{section.description}
				</p>
				<span className="mt-6 inline-flex h-12 items-center gap-2 rounded-full bg-brand-lime px-6 font-bold text-brand-ink transition-colors group-hover:bg-white">
					{section.cta}
					<ArrowRight
						className="size-5 transition-transform motion-safe:group-hover:translate-x-1"
						aria-hidden="true"
					/>
				</span>
			</div>
		</Link>
	);
}
