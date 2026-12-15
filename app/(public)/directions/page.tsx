import {
	ArrowRight,
	Car,
	CircleParking,
	House,
	type LucideIcon,
	Mail,
	MapPin,
	MapPinned,
	Navigation,
	Plane,
	Train,
} from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useTranslations } from "next-intl";
import type { ReactNode } from "react";
import CopyButton from "@/components/CopyButton";
import { highlight, highlightOnDark } from "@/components/Highlight";
import { PUBLIC_MEDIA_BASE_URL } from "@/config/constants";

// Language-neutral data; the texts are in messages/*.json under DirectionsPage.
const HEADQUARTERS = {
	image: `${PUBLIC_MEDIA_BASE_URL}/locations/sede.jpg`,
	mapsUrl: "https://maps.app.goo.gl/mhgq6irVcyurLzqA8",
	address: "Via Caose 22, 31030 Borso del Grappa (TV)",
	gps: "45.8065529, 11.7846036",
};

const CAR_ROUTES = ["vicenza", "trento", "padova", "treviso"] as const;

const QUICK_LINKS = [
	{ key: "contacts", href: "/contatti", icon: Mail },
	{ key: "flyingArea", href: "/area-volo", icon: MapPinned },
] as const;

/** A `<link>` tag in a message, opening `href` in a new tab. */
function externalLink(href: string) {
	return (chunks: ReactNode) => (
		<Link
			href={href}
			target="_blank"
			rel="noopener noreferrer"
			className="rounded-sm font-semibold text-brand-navy underline underline-offset-4 hover:text-brand-ink focus-visible:ring-2 focus-visible:ring-brand-navy focus-visible:outline-none"
		>
			{chunks}
		</Link>
	);
}

/** "From Vicenza" opens each route: shown as the route's small heading. */
const ROUTE_HEADING = {
	strong: (chunks: ReactNode) => (
		<strong className="mb-2 block font-heading text-brand-navy uppercase">
			{chunks}
		</strong>
	),
};

export default function DirectionsPage() {
	const t = useTranslations("DirectionsPage");

	return (
		<div>
			<section className="relative isolate overflow-hidden bg-brand-ink text-white">
				<Image
					src="/bg-montegrappa.webp"
					alt=""
					fill
					priority
					sizes="100vw"
					className="-z-20 object-cover"
				/>
				<div className="absolute inset-0 -z-10 bg-linear-to-r from-brand-ink/90 via-brand-ink/60 to-brand-ink/20" />
				<div className="mx-auto max-w-6xl px-4 py-20 md:py-28">
					<h1 className="font-heading text-4xl uppercase md:text-6xl">
						{t.rich("banner.title", { hl: highlightOnDark })}
					</h1>
					<p className="mt-4 max-w-xl text-lg text-white/85">
						{t("banner.subtitle")}
					</p>
				</div>
			</section>

			<section className="py-16 md:py-24">
				<div className="mx-auto grid max-w-6xl gap-14 px-4 lg:grid-cols-2 lg:items-center lg:gap-20">
					<Headquarters />
					<div className="relative mx-2 sm:mx-6 lg:mx-0">
						<div
							className="absolute inset-0 translate-x-3 translate-y-3 rounded-3xl border-4 border-brand-lime sm:translate-x-5 sm:translate-y-5"
							aria-hidden="true"
						/>
						<Link
							href={HEADQUARTERS.mapsUrl}
							target="_blank"
							rel="noopener noreferrer"
							className="group relative block aspect-square overflow-hidden rounded-3xl bg-muted shadow-xl focus-visible:ring-4 focus-visible:ring-brand-navy/40 focus-visible:outline-none"
						>
							<Image
								src={HEADQUARTERS.image}
								alt={t("headquarters.map_alt")}
								fill
								sizes="(max-width: 1024px) 100vw, 50vw"
								className="object-cover transition-transform duration-500 motion-safe:group-hover:scale-105"
							/>
							<span className="absolute bottom-4 left-4 inline-flex items-center gap-2 rounded-full bg-white/95 px-4 py-2 text-sm font-semibold text-brand-ink shadow-md">
								<MapPin className="size-4 text-brand-navy" aria-hidden="true" />
								{t("headquarters.open_maps")}
							</span>
						</Link>
					</div>
				</div>

				<div className="mx-auto mt-16 grid max-w-6xl gap-4 px-4 sm:grid-cols-2 md:mt-24">
					{QUICK_LINKS.map(({ key, href, icon: Icon }) => (
						<Link
							key={key}
							href={href}
							className="group flex items-center gap-4 rounded-3xl border bg-card p-6 shadow-sm transition duration-200 hover:border-brand-lime hover:shadow-xl focus-visible:ring-4 focus-visible:ring-brand-navy/30 focus-visible:outline-none motion-safe:hover:-translate-y-1"
						>
							<span className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-brand-lime/25 text-brand-navy transition-colors group-hover:bg-brand-lime group-hover:text-brand-ink">
								<Icon className="size-6" aria-hidden="true" />
							</span>
							<span className="flex-1 font-heading text-xl uppercase">
								{t(`links.${key}`)}
							</span>
							<ArrowRight
								className="size-5 text-brand-navy transition-transform motion-safe:group-hover:translate-x-1"
								aria-hidden="true"
							/>
						</Link>
					))}
				</div>
			</section>

			<section className="bg-slate-50 py-16 md:py-24">
				<div className="mx-auto max-w-6xl px-4">
					<h2 className="text-center font-heading text-2xl uppercase sm:text-3xl">
						{t.rich("howTo.title", { hl: highlight })}
					</h2>

					<div className="mt-12 grid gap-6 md:grid-cols-2">
						<TravelCard icon={Train} title={t("howTo.train.title")}>
							<p>
								{t.rich("howTo.train.text", {
									link: externalLink("https://www.trenitalia.com/it/it.html"),
								})}
							</p>
						</TravelCard>
						<TravelCard icon={Plane} title={t("howTo.plane.title")}>
							<p>{t("howTo.plane.intro")}</p>
							<ul className="mt-3 space-y-2">
								{(
									[
										["venice", "https://www.veniceairport.it/"],
										["treviso", "https://www.trevisoairport.it/"],
									] as const
								).map(([airport, url]) => (
									<li key={airport} className="flex gap-2">
										<span
											className="mt-2 size-1.5 shrink-0 rounded-full bg-brand-lime"
											aria-hidden="true"
										/>
										<span>
											{t.rich(`howTo.plane.${airport}`, {
												link: externalLink(url),
											})}
										</span>
									</li>
								))}
							</ul>
						</TravelCard>
						<TravelCard
							icon={Car}
							title={t("howTo.car.title")}
							className="md:col-span-2"
						>
							<div className="grid gap-x-10 gap-y-8 md:grid-cols-2">
								{CAR_ROUTES.map((from) => (
									<p key={from}>{t.rich(`howTo.car.${from}`, ROUTE_HEADING)}</p>
								))}
							</div>
						</TravelCard>
					</div>
				</div>
			</section>
		</div>
	);
}

function Headquarters() {
	const t = useTranslations("DirectionsPage");

	const details: { icon: LucideIcon; label: string; value: ReactNode }[] = [
		{ icon: House, label: t("table.where"), value: t("headquarters.place") },
		{
			icon: MapPin,
			label: t("table.address"),
			value: (
				<Link
					href={HEADQUARTERS.mapsUrl}
					target="_blank"
					rel="noopener noreferrer"
					className="rounded-sm underline underline-offset-4 hover:text-brand-navy focus-visible:ring-2 focus-visible:ring-brand-navy focus-visible:outline-none"
				>
					{HEADQUARTERS.address}
				</Link>
			),
		},
		{ icon: Navigation, label: t("table.gps"), value: HEADQUARTERS.gps },
		{ icon: CircleParking, label: t("table.parking"), value: t("table.yes") },
	];

	return (
		<div>
			<p className="text-sm font-semibold tracking-[0.18em] text-brand-navy uppercase">
				{t("headquarters.kicker")}
			</p>
			<h2 className="mt-3 font-heading text-3xl uppercase md:text-4xl">
				{t.rich("headquarters.title", { hl: highlight })}
			</h2>
			<p className="mt-4 text-lg leading-relaxed text-muted-foreground">
				{t("headquarters.description")}
			</p>

			<dl className="mt-8 divide-y rounded-2xl border bg-card">
				{details.map(({ icon: Icon, label, value }) => (
					<div key={label} className="flex gap-4 p-4">
						<Icon
							className="mt-0.5 size-5 shrink-0 text-brand-navy"
							aria-hidden="true"
						/>
						<div className="min-w-0">
							<dt className="text-xs font-semibold tracking-wider text-muted-foreground uppercase">
								{label}
							</dt>
							<dd className="mt-1 font-medium break-words">{value}</dd>
						</div>
					</div>
				))}
			</dl>

			<div className="mt-8 flex flex-col gap-3 sm:flex-row">
				<Link
					href={HEADQUARTERS.mapsUrl}
					target="_blank"
					rel="noopener noreferrer"
					className="inline-flex h-12 items-center justify-center gap-2 rounded-full bg-brand-navy px-6 font-bold text-white transition-colors hover:bg-brand-ink focus-visible:ring-4 focus-visible:ring-brand-navy/40 focus-visible:outline-none"
				>
					<MapPin className="size-5" aria-hidden="true" />
					{t("headquarters.open_maps")}
				</Link>
				<CopyButton
					value={HEADQUARTERS.gps}
					label={t("headquarters.copy_gps")}
					copiedLabel={t("headquarters.copied")}
				/>
			</div>
		</div>
	);
}

function TravelCard({
	icon: Icon,
	title,
	className,
	children,
}: {
	icon: LucideIcon;
	title: string;
	className?: string;
	children: ReactNode;
}) {
	return (
		<div
			className={`rounded-3xl border bg-card p-6 shadow-sm md:p-8 ${className ?? ""}`}
		>
			<div className="flex items-center gap-4">
				<span className="flex size-12 items-center justify-center rounded-2xl bg-brand-lime/25 text-brand-navy">
					<Icon className="size-6" aria-hidden="true" />
				</span>
				<h3 className="font-heading text-xl uppercase md:text-2xl">{title}</h3>
			</div>
			<div className="mt-6 leading-relaxed text-muted-foreground">
				{children}
			</div>
		</div>
	);
}
