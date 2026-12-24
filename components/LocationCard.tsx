import {
	CircleParking,
	Info,
	type LucideIcon,
	MapPin,
	Mountain,
	Navigation,
	PlaneLanding,
	Toilet,
	TriangleAlert,
	Utensils,
	Wind,
} from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useTranslations } from "next-intl";
import CopyButton from "@/components/CopyButton";
import type { LocationKind } from "@/components/locations/location-kinds";
import WindRose from "@/components/locations/WindRose";
import { formatWindDirection } from "@/lib/wind-directions";

/** Whether a facility is there: yes, no, or the distance it's at ("100 m"). */
export type Facility = boolean | string;

/**
 * A take-off or landing. Only language-neutral data: the title, description
 * and any warning or notice are in messages/*.json, under
 * Locations.takeoffs.<id> or Locations.landings.<id>.
 */
export type LocationType = {
	id: string;
	/** Proper name, the same in every language: "Tappeti". */
	name: string;
	/** Shown above the title: "Borso del Grappa - TV". */
	area: string;
	image?: string;
	/**
	 * The field's boundary as [lat, lon] points, drawn on the live map. Copied
	 * from the zones the club drew on EasyXCScore's club map (December 2026).
	 */
	outline?: [number, number][];
	table: {
		location: string;
		altitude?: string;
		/**
		 * "Direzione vento", written in Italian ("sud - sud/est"): shown as compass
		 * abbreviations ("S - SE") and drawn on the map's wind rose.
		 */
		direction?: string;
		topLanding?: boolean;
		gps: string;
		food?: Facility;
		toilets?: Facility;
		parking?: Facility;
	};
};

/** Where a location's texts live in the messages. */
export const MESSAGE_GROUPS: Record<LocationKind, "takeoffs" | "landings"> = {
	takeoff: "takeoffs",
	landing: "landings",
};

const RICH = { br: () => <br /> };

export default function LocationCard({
	location,
	kind,
}: {
	location: LocationType;
	kind: LocationKind;
}) {
	const t = useTranslations("Locations");
	const key = `${MESSAGE_GROUPS[kind]}.${location.id}`;
	const title = t(`${kind}Title`, { name: location.name });
	const { table } = location;
	const directions = `https://www.google.com/maps/dir/?api=1&destination=${table.gps.replace(/\s/g, "")}`;

	const yesNo = (value: boolean) => t(value ? "table.yes" : "table.no");
	const facility = (value: Facility) =>
		typeof value === "string"
			? t("table.nearby", { distance: value })
			: yesNo(value);

	// The numbers a pilot looks for first, shown as chips under the title.
	const stats: Stat[] = [
		table.altitude && {
			icon: Mountain,
			label: t("table.altitude"),
			value: table.altitude,
		},
		table.direction && {
			icon: Wind,
			label: t("table.direction"),
			value: formatWindDirection(table.direction),
		},
		table.topLanding !== undefined && {
			icon: PlaneLanding,
			label: t("table.topLanding"),
			value: yesNo(table.topLanding),
		},
	].filter((stat): stat is Stat => Boolean(stat));

	const details: Stat[] = [
		{ icon: MapPin, label: t("table.location"), value: table.location },
		{ icon: Navigation, label: t("table.gps"), value: table.gps },
		table.food !== undefined && {
			icon: Utensils,
			label: t("table.food"),
			value: facility(table.food),
		},
		table.toilets !== undefined && {
			icon: Toilet,
			label: t("table.toilets"),
			value: facility(table.toilets),
		},
		table.parking !== undefined && {
			icon: CircleParking,
			label: t("table.parking"),
			value: facility(table.parking),
		},
	].filter((stat): stat is Stat => Boolean(stat));

	return (
		<article
			// Target of the map's "details" links (/decolli#tappeti); the margin
			// keeps the title clear of the fixed header.
			id={location.id}
			className="scroll-mt-24 overflow-hidden rounded-3xl border bg-card shadow-sm lg:grid lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]"
		>
			{location.image && (
				<div className="relative aspect-square self-start bg-muted">
					<Image
						src={location.image}
						alt={title}
						fill
						sizes="(max-width: 1024px) 100vw, 512px"
						className="object-cover"
					/>
				</div>
			)}

			<div className="p-6 md:p-10">
				<div className="flex items-start justify-between gap-4">
					<div>
						<p className="text-sm font-semibold tracking-[0.18em] text-brand-navy uppercase">
							{location.area}
						</p>
						<h2 className="mt-2 font-heading text-2xl uppercase md:text-3xl">
							{title}
						</h2>
					</div>
					{table.direction && (
						<WindRose
							direction={table.direction}
							className="size-20 shrink-0 md:size-24"
						/>
					)}
				</div>

				{stats.length > 0 && (
					<ul className="mt-5 flex flex-wrap gap-2">
						{stats.map(({ icon: Icon, label, value }) => (
							<li
								key={label}
								className="inline-flex items-center gap-2 rounded-full bg-brand-lime/25 px-3 py-1.5 text-sm"
							>
								<Icon className="size-4 text-brand-navy" aria-hidden="true" />
								<span className="text-muted-foreground">{label}</span>
								<span className="font-semibold">{value}</span>
							</li>
						))}
					</ul>
				)}

				<p className="mt-6 leading-relaxed text-muted-foreground">
					{t.rich(`${key}.description`, RICH)}
				</p>

				{t.has(`${key}.warning`) && (
					<p className="mt-5 flex gap-3 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm font-medium text-red-800">
						<TriangleAlert className="size-5 shrink-0" aria-hidden="true" />
						{t(`${key}.warning`)}
					</p>
				)}
				{t.has(`${key}.notice`) && (
					<p className="mt-5 flex gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm font-semibold text-amber-900">
						<Info className="size-5 shrink-0" aria-hidden="true" />
						{t(`${key}.notice`)}
					</p>
				)}

				<dl className="mt-6 grid gap-x-6 gap-y-4 border-t pt-6 sm:grid-cols-2">
					{details.map(({ icon: Icon, label, value }) => (
						<div key={label} className="flex gap-3">
							<Icon
								className="mt-0.5 size-5 shrink-0 text-brand-navy"
								aria-hidden="true"
							/>
							<div className="min-w-0">
								<dt className="text-xs font-semibold tracking-wider text-muted-foreground uppercase">
									{label}
								</dt>
								<dd className="mt-0.5 font-medium break-words">{value}</dd>
							</div>
						</div>
					))}
				</dl>

				<div className="mt-8 flex flex-col gap-3 sm:flex-row">
					<Link
						href={directions}
						target="_blank"
						rel="noopener noreferrer"
						className="inline-flex h-12 items-center justify-center gap-2 rounded-full bg-brand-navy px-6 font-bold text-white transition-colors hover:bg-brand-ink focus-visible:ring-4 focus-visible:ring-brand-navy/40 focus-visible:outline-none"
					>
						<Navigation className="size-5" aria-hidden="true" />
						{t("map.directions")}
					</Link>
					<CopyButton
						value={table.gps}
						label={t("copyGps")}
						copiedLabel={t("copied")}
					/>
				</div>
			</div>
		</article>
	);
}

type Stat = { icon: LucideIcon; label: string; value: string };
