import {
	ArrowUpRight,
	CalendarDays,
	type LucideIcon,
	MapPinned,
	PlaneTakeoff,
	SunSnow,
} from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { highlight } from "@/components/Highlight";
import { cn } from "@/lib/utils";

type Tile = {
	key: "fly_area" | "takeoffs" | "weather" | "events";
	href: string;
	icon: LucideIcon;
	/** Photo tiles get a dark scrim; the others use a solid brand colour. */
	image?: string;
	tone: "photo" | "navy" | "lime";
	className: string;
};

// A 4×2 bento on large screens: one big tile, one wide, two small.
const tiles: Tile[] = [
	{
		key: "fly_area",
		href: "/area-volo",
		icon: MapPinned,
		image: "/home/home1.jpg",
		tone: "photo",
		className: "sm:col-span-2 lg:row-span-2 min-h-80",
	},
	{
		key: "takeoffs",
		href: "/decolli",
		icon: PlaneTakeoff,
		image: "/tappeti_takeoff.jpg",
		tone: "photo",
		className: "sm:col-span-2 min-h-60",
	},
	{
		key: "weather",
		href: "/meteo",
		icon: SunSnow,
		tone: "navy",
		className: "min-h-60",
	},
	{
		key: "events",
		href: "/events",
		icon: CalendarDays,
		tone: "lime",
		className: "min-h-60",
	},
];

export default async function ExploreGrid() {
	const t = await getTranslations("Homepage.explore");

	return (
		<section className="bg-slate-50 py-20 md:py-28">
			<div className="mx-auto max-w-6xl px-4">
				<p className="text-sm font-semibold tracking-[0.18em] text-brand-navy uppercase">
					{t("eyebrow")}
				</p>
				<h2 className="mt-3 max-w-2xl font-heading text-3xl leading-tight text-balance uppercase md:text-4xl">
					{t.rich("title", { hl: highlight })}
				</h2>

				<div className="mt-12 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
					{tiles.map(({ key, href, icon: Icon, image, tone, className }) => (
						<Link
							key={key}
							href={href}
							className={cn(
								"group relative isolate flex flex-col justify-between overflow-hidden rounded-3xl p-6 transition-shadow hover:shadow-xl focus-visible:ring-4 focus-visible:ring-brand-navy/40 focus-visible:outline-none md:p-8",
								tone === "photo" && "bg-brand-ink text-white",
								tone === "navy" && "bg-brand-navy text-white",
								tone === "lime" && "bg-brand-lime text-brand-ink",
								className,
							)}
						>
							{image && (
								<>
									<Image
										src={image}
										alt=""
										fill
										sizes="(max-width: 640px) 100vw, 50vw"
										className="-z-20 object-cover transition-transform duration-500 motion-safe:group-hover:scale-105"
									/>
									<div className="absolute inset-0 -z-10 bg-linear-to-t from-brand-ink/90 via-brand-ink/30 to-transparent" />
								</>
							)}

							<div className="flex items-start justify-between">
								<span
									className={cn(
										"flex size-12 items-center justify-center rounded-2xl",
										tone === "lime"
											? "bg-brand-ink/10"
											: "bg-white/15 backdrop-blur-sm",
									)}
								>
									<Icon className="size-6" aria-hidden="true" />
								</span>
								<ArrowUpRight
									className="size-6 opacity-70 transition-transform motion-safe:group-hover:-translate-y-1 motion-safe:group-hover:translate-x-1"
									aria-hidden="true"
								/>
							</div>

							<div className="mt-10">
								<h3 className="font-heading text-2xl md:text-3xl">
									{t(`${key}.title`)}
								</h3>
								<p
									className={cn(
										"mt-2 max-w-sm text-sm md:text-base",
										tone === "lime" ? "text-brand-ink/80" : "text-white/85",
									)}
								>
									{t(`${key}.description`)}
								</p>
							</div>
						</Link>
					))}
				</div>
			</div>
		</section>
	);
}
