import { ArrowRight } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { highlightOnDark } from "@/components/Highlight";
import LocationCard, { MESSAGE_GROUPS } from "@/components/LocationCard";
import LocationsMapLoader from "@/components/locations/LocationsMapLoader";
import type { LocationKind } from "@/components/locations/location-kinds";
import { allLocationPins } from "@/components/locations/location-pins";
import { LANDINGS } from "@/config/landings";
import { TAKEOFFS } from "@/config/takeoffs";

const LOCATIONS = { takeoff: TAKEOFFS, landing: LANDINGS };
/** The page of the other kind, for the link at the bottom. */
const OTHER_PAGE: Record<LocationKind, string> = {
	takeoff: "/atterraggi",
	landing: "/decolli",
};

/** /decolli and /atterraggi: banner, map of every location, then the cards. */
export default function LocationsPage({ kind }: { kind: LocationKind }) {
	const t = useTranslations("Locations");
	const page = `pages.${MESSAGE_GROUPS[kind]}` as const;
	const pins = allLocationPins((pinKind, name) =>
		t(`${pinKind}Title`, { name }),
	);
	const locations = LOCATIONS[kind];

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
						{highlightOnDark(t(`${page}.title`))}
					</h1>
					<p className="mt-4 max-w-xl text-lg text-white/85">
						{t(`${page}.subtitle`)}
					</p>
				</div>
			</section>

			<section className="mx-auto max-w-6xl px-4 pt-12 md:pt-16">
				<LocationsMapLoader pins={pins} focus={kind} />

				{/* Every card is a jump away: there are up to 8 on the page. */}
				<nav aria-label={t("jumpTo")} className="mt-8">
					<ul className="flex flex-wrap justify-center gap-2">
						{locations.map((location) => (
							<li key={location.id}>
								<Link
									href={`#${location.id}`}
									className="inline-flex h-10 items-center rounded-full border bg-card px-4 text-sm font-semibold transition-colors hover:border-brand-lime hover:bg-brand-lime hover:text-brand-ink focus-visible:ring-4 focus-visible:ring-brand-navy/30 focus-visible:outline-none"
								>
									{location.name}
								</Link>
							</li>
						))}
					</ul>
				</nav>
			</section>

			<section className="mx-auto max-w-6xl space-y-8 px-4 py-12 md:py-16">
				{locations.map((location) => (
					<LocationCard key={location.id} location={location} kind={kind} />
				))}
			</section>

			<section className="mx-auto max-w-6xl px-4 pb-20">
				<Link
					href={OTHER_PAGE[kind]}
					className="group flex items-center justify-between gap-4 rounded-3xl bg-brand-ink p-8 text-white transition-colors hover:bg-brand-navy focus-visible:ring-4 focus-visible:ring-brand-navy/40 focus-visible:outline-none md:p-10"
				>
					<span className="font-heading text-2xl uppercase md:text-4xl">
						{t(`${page}.seeOther`)}
					</span>
					<span className="flex size-12 shrink-0 items-center justify-center rounded-full bg-brand-lime text-brand-ink md:size-14">
						<ArrowRight
							className="size-6 transition-transform motion-safe:group-hover:translate-x-1"
							aria-hidden="true"
						/>
					</span>
				</Link>
			</section>
		</div>
	);
}
