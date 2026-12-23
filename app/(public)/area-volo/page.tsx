import { ArrowRight, ArrowUpRight, Download } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useTranslations } from "next-intl";
import type { IconType } from "react-icons";
import { BsPersonVcard } from "react-icons/bs";
import { FaBusSimple } from "react-icons/fa6";
import { GiWindsock } from "react-icons/gi";
import { GrTarget } from "react-icons/gr";
import { LuRadioTower } from "react-icons/lu";
import { MdFlight } from "react-icons/md";
import { TiWeatherPartlySunny } from "react-icons/ti";
import BackgroundVideo from "@/components/BackgroundVideo";
import { highlightOnDark } from "@/components/Highlight";
import PageBanner from "@/components/PageBanner";
import SectionTitle from "@/components/SectionTitle";
import { PUBLIC_MEDIA_BASE_URL } from "@/config/constants";
import { pageMetadata } from "@/lib/page-metadata";
import { cn } from "@/lib/utils";

export async function generateMetadata() {
	return pageMetadata("flying_area", {
		path: "/area-volo",
		image: "flying-area",
	});
}

/** One card of the page; texts in FlyingAreaPage.<key> (title, text, link). */
type InfoBlock = {
	key: string;
	Icon: IconType;
	href: string;
	external?: boolean;
	/** Downloads this waypoint archive instead of following `href`. */
	download?: string;
};

const ESSENTIALS: InfoBlock[] = [
	{ key: "takeoffs", Icon: GiWindsock, href: "/decolli" },
	{ key: "landings", Icon: GrTarget, href: "/atterraggi" },
	{ key: "airspaces", Icon: MdFlight, href: "#", download: "spazi-aerei" },
	{ key: "weather", Icon: TiWeatherPartlySunny, href: "/meteo" },
];

const MORE_INFO: InfoBlock[] = [
	{
		key: "flycard",
		Icon: BsPersonVcard,
		href: "https://flycard.vivereilgrappa.it",
		external: true,
	},
	{ key: "shuttles", Icon: FaBusSimple, href: "/contatti" },
	{
		key: "radio",
		Icon: LuRadioTower,
		href: "https://www.reteradiomontana.it",
		external: true,
	},
];

const TANDEM_LINKS = [
	{
		label: "Montegrappa Tandem Team",
		href: "https://www.montegrappatandemteam.it",
	},
	{
		label: "Airsports Montegrappa",
		href: "https://www.airsportsmontegrappa.it",
	},
	{
		label: "Tandem Fly Montegrappa",
		href: "https://www.tandemflymontegrappa.com/",
	},
];

const SCHOOL_LINKS = [
	{ label: "ASD Manta", href: "https://www.mantaonline.it" },
];

/**
 * The whole card is the link, so it is one large target with one action.
 * `wide` puts the icon beside the text when there is room.
 */
function InfoBlockCard({
	block,
	wide = false,
}: {
	block: InfoBlock;
	wide?: boolean;
}) {
	const t = useTranslations("FlyingAreaPage");
	const { key, Icon, external, download } = block;
	const href = download
		? `${PUBLIC_MEDIA_BASE_URL}/waypoints/${download}.zip`
		: block.href;
	const opensElsewhere = Boolean(external || download);
	const CtaIcon = download ? Download : external ? ArrowUpRight : ArrowRight;
	// The last word and the arrow never break apart when the label wraps.
	const label = t(`${key}.link`);
	const split = label.lastIndexOf(" ") + 1;

	return (
		<Link
			href={href}
			target={opensElsewhere ? "_blank" : undefined}
			rel={opensElsewhere ? "noopener noreferrer" : undefined}
			className={cn(
				"group flex h-full flex-col gap-6 rounded-3xl border bg-card p-6 shadow-sm transition duration-200 hover:border-brand-lime hover:shadow-xl focus-visible:ring-4 focus-visible:ring-brand-navy/30 focus-visible:outline-none motion-safe:hover:-translate-y-1 md:p-8",
				wide && "sm:flex-row",
			)}
		>
			<span className="flex size-14 shrink-0 items-center justify-center rounded-2xl bg-brand-lime/25 text-brand-navy transition-colors duration-200 group-hover:bg-brand-lime group-hover:text-brand-ink">
				<Icon className="size-7" aria-hidden="true" />
			</span>
			<span className="flex flex-1 flex-col">
				<h3 className="font-heading text-xl uppercase">{t(`${key}.title`)}</h3>
				<p className="mt-3 flex-1 text-sm leading-relaxed text-muted-foreground">
					{t(`${key}.text`)}
				</p>
				<span className="mt-6 text-sm font-bold text-brand-navy uppercase italic">
					{label.slice(0, split)}
					<span className="whitespace-nowrap">
						{label.slice(split)}
						<CtaIcon
							className="ml-2 inline size-4 align-[-0.15em] transition-transform duration-200 motion-safe:group-hover:translate-x-1"
							aria-hidden="true"
						/>
					</span>
				</span>
			</span>
		</Link>
	);
}

function ExternalPill({ label, href }: { label: string; href: string }) {
	return (
		<Link
			href={href}
			target="_blank"
			rel="noopener noreferrer"
			className="inline-flex h-11 items-center gap-2 rounded-full border px-5 text-sm font-bold uppercase italic transition-colors hover:border-brand-lime hover:bg-brand-lime hover:text-brand-ink focus-visible:ring-4 focus-visible:ring-brand-navy/30 focus-visible:outline-none"
		>
			{label}
			<ArrowUpRight className="size-4" aria-hidden="true" />
		</Link>
	);
}

function FlyCard({
	image,
	alt,
	text,
	links,
}: {
	image: string;
	alt: string;
	text: string;
	links: { label: string; href: string }[];
}) {
	return (
		<div className="flex flex-col overflow-hidden rounded-3xl border bg-card shadow-sm">
			<div className="relative aspect-square">
				<Image
					src={image}
					alt={alt}
					fill
					sizes="(max-width: 640px) 100vw, 448px"
					className="object-cover"
				/>
			</div>
			<div className="flex flex-1 flex-col p-6 md:p-8">
				<p className="flex-1 leading-relaxed text-muted-foreground">{text}</p>
				<div className="mt-6 flex flex-wrap gap-3">
					{links.map((link) => (
						<ExternalPill key={link.href} {...link} />
					))}
				</div>
			</div>
		</div>
	);
}

export default function AreadiVolo() {
	const t = useTranslations("FlyingAreaPage");

	return (
		<div>
			<PageBanner
				title={t.rich("banner.title", { hl: highlightOnDark })}
				subtitle={t("banner.subtitle")}
				image="/banners/flying-area.webp"
			/>

			<section className="mx-auto max-w-6xl px-4 py-16 md:py-24">
				<SectionTitle
					title={t("essentials.title")}
					highlight={t("essentials.highlight")}
				/>
				<div className="mt-12 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
					{ESSENTIALS.map((block) => (
						<InfoBlockCard key={block.key} block={block} />
					))}
				</div>
			</section>

			<section className="bg-slate-50">
				<div className="mx-auto max-w-6xl px-4 py-16 md:py-24">
					<SectionTitle
						title={t("more.title")}
						highlight={t("more.highlight")}
					/>
					<div className="mt-12 grid gap-10 lg:grid-cols-[2fr_3fr] lg:items-center">
						{/* The file carries its own lime frame and margin. */}
						<Image
							src="/flying-area-pilot.webp"
							alt={t("more.image_alt")}
							width={744}
							height={993}
							sizes="(max-width: 1024px) 384px, 440px"
							className="mx-auto w-full max-w-sm lg:max-w-none"
						/>
						<div className="grid gap-6">
							{MORE_INFO.map((block) => (
								<InfoBlockCard key={block.key} block={block} wide />
							))}
						</div>
					</div>
				</div>
			</section>

			<section className="relative isolate overflow-hidden bg-brand-ink text-white">
				<Image
					src="/banners/flying-area-video.webp"
					alt=""
					fill
					sizes="100vw"
					className="-z-20 object-cover"
				/>
				<BackgroundVideo
					src={`${PUBLIC_MEDIA_BASE_URL}/videos/flying-area.mp4`}
				/>
				<div className="absolute inset-0 -z-10 bg-brand-ink/60" />
				<div className="mx-auto max-w-3xl px-4 py-20 text-center md:py-28">
					<h2 className="font-heading text-3xl uppercase md:text-5xl">
						{t("fly.title")} {highlightOnDark(t("fly.highlight"))}
					</h2>
					<p className="mt-8 leading-relaxed text-white/90">
						{t.rich("fly.intro", {
							br: () => <br />,
							strong: (chunks) => <strong>{chunks}</strong>,
						})}
					</p>
				</div>
			</section>

			<section className="mx-auto max-w-6xl px-4 py-16 md:py-24">
				<div className="mx-auto grid max-w-4xl grid-cols-1 gap-6 sm:grid-cols-2">
					<FlyCard
						image="/volare-in-biposto.png"
						alt={t("fly.tandem.alt")}
						text={t("fly.tandem.text")}
						links={TANDEM_LINKS}
					/>
					<FlyCard
						image="/corsi-scuola.png"
						alt={t("fly.school.alt")}
						text={t("fly.school.text")}
						links={SCHOOL_LINKS}
					/>
				</div>
			</section>
		</div>
	);
}
