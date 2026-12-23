import {
	ArrowRight,
	Download,
	FileText,
	MapPin,
	ScrollText,
} from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useTranslations } from "next-intl";
import MinutesRequest from "@/components/club/MinutesRequest";
import SectionTitle from "@/components/SectionTitle";
import Timeline from "@/components/Timeline";
import { STATUTE_URL } from "@/config/constants";
import { pageMetadata } from "@/lib/page-metadata";
import { cn } from "@/lib/utils";

export async function generateMetadata() {
	return pageMetadata("club", { path: "/club", image: "club" });
}

// Names stay as they are in every language; only the roles are translated
// (ClubPage.board in messages/*.json). Without a `photo`, initials are shown.
const board = [
	{ name: "Lorenzo Zamprogno", role: "president", photo: "lorenzo-zamprogno" },
	{ name: "Deivi Gavril", role: "vice_president", photo: "deivi-gavril" },
	{ name: "Nadia Moretto", role: "secretary", photo: null },
	{ name: "Nicola Antico", role: "youth_local_xc", photo: "nicola-antico" },
	{
		name: "Alessandro Cerato",
		role: "triveneto_xc",
		photo: "alessandro-cerato",
	},
	{ name: "Gianluca Donato", role: "it_events", photo: "gianluca-donato" },
] as const;

const documentButton =
	"group mt-auto inline-flex h-12 items-center gap-2 rounded-full bg-brand-navy px-7 font-bold text-white transition-colors hover:bg-brand-ink focus-visible:ring-4 focus-visible:ring-brand-navy/40 focus-visible:outline-none disabled:opacity-60";

function initials(name: string) {
	return name
		.split(" ")
		.map((part) => part[0])
		.join("");
}

export default function ClubPage() {
	const t = useTranslations("ClubPage");

	return (
		<div>
			<section className="relative isolate overflow-hidden bg-brand-ink text-white">
				<Image
					src="/club.webp"
					alt=""
					fill
					priority
					sizes="100vw"
					className="-z-20 object-cover object-[center_55%]"
				/>
				<div className="absolute inset-0 -z-10 bg-linear-to-t from-brand-ink via-brand-ink/50 to-brand-ink/10" />
				<div className="mx-auto max-w-6xl px-4 pt-48 pb-14 md:pt-72 md:pb-20">
					<p className="text-sm font-semibold tracking-[0.18em] text-brand-lime uppercase">
						{t("title_line1")}
					</p>
					<h1 className="mt-3 font-heading text-4xl leading-[0.95] uppercase sm:text-5xl md:text-7xl">
						Volo Libero <span className="text-brand-lime">Montegrappa</span>
					</h1>
				</div>
			</section>

			<section className="py-20 md:py-28">
				<div className="mx-auto grid max-w-6xl gap-14 px-4 lg:grid-cols-2 lg:items-center lg:gap-20">
					<div>
						<p className="text-lg leading-relaxed text-muted-foreground">
							{t.rich("intro", { br: () => <br /> })}
						</p>
						<Link
							href="/directions"
							className="group mt-10 inline-flex h-12 items-center gap-2 rounded-full bg-brand-navy px-7 font-bold text-white transition-colors hover:bg-brand-ink focus-visible:ring-4 focus-visible:ring-brand-navy/40 focus-visible:outline-none"
						>
							<MapPin className="size-5" aria-hidden="true" />
							{t("our_seat")}
							<ArrowRight
								className="size-5 transition-transform motion-safe:group-hover:translate-x-1"
								aria-hidden="true"
							/>
						</Link>
					</div>
					<div className="relative mx-2 sm:mx-6 lg:ml-0 lg:mr-5">
						<div
							className="absolute inset-0 translate-x-3 translate-y-3 rounded-3xl border-4 border-brand-lime sm:translate-x-5 sm:translate-y-5"
							aria-hidden="true"
						/>
						<div className="relative aspect-3/2 overflow-hidden rounded-3xl bg-muted shadow-xl">
							<Image
								src="/foto_di_gruppo_2.webp"
								alt={t("intro_image_alt")}
								fill
								sizes="(max-width: 1024px) 100vw, 50vw"
								className="object-cover"
							/>
						</div>
					</div>
				</div>
			</section>

			<section className="bg-slate-50 py-20 md:py-28">
				<div className="mx-auto max-w-6xl px-4">
					<SectionTitle
						title={t("board_title_line1")}
						highlight={t("board_title_line2")}
						inline
					/>
					<ul className="mt-12 flex flex-wrap justify-center gap-4">
						{board.map(({ name, role, photo }, index) => (
							<li
								key={name}
								className="flex w-full items-center gap-4 rounded-2xl border bg-card p-5 shadow-sm sm:w-[calc(50%-0.5rem)] lg:w-[calc(33.333%-0.667rem)]"
							>
								{photo ? (
									<Image
										src={`/club/board/${photo}.webp`}
										alt=""
										width={80}
										height={80}
										className={cn(
											"size-20 shrink-0 rounded-full object-cover",
											index === 0 && "ring-4 ring-brand-lime",
										)}
									/>
								) : (
									<span
										className={cn(
											"flex size-20 shrink-0 items-center justify-center rounded-full font-heading text-2xl",
											index === 0
												? "bg-brand-lime text-brand-ink"
												: "bg-brand-navy text-white",
										)}
										aria-hidden="true"
									>
										{initials(name)}
									</span>
								)}
								<div>
									<p className="font-semibold">{name}</p>
									<p className="text-sm text-muted-foreground">
										{t(`board.${role}`)}
									</p>
								</div>
							</li>
						))}
					</ul>
				</div>
			</section>

			<section className="py-20 md:py-28">
				<div className="mx-auto max-w-6xl px-4">
					<SectionTitle title={t("documents.title")} inline />
					<ul className="mt-12 grid gap-4 md:grid-cols-2">
						<li className="flex h-full flex-col items-start rounded-3xl border bg-card p-6 shadow-sm md:p-8">
							<ScrollText
								className="size-9 text-brand-navy"
								aria-hidden="true"
							/>
							<h3 className="mt-5 text-xl font-bold">
								{t("documents.statute.title")}
							</h3>
							<p className="mt-2 mb-8 text-muted-foreground">
								{t("documents.statute.description")}
							</p>
							<a
								href={STATUTE_URL}
								target="_blank"
								rel="noopener"
								className={documentButton}
							>
								{t("documents.statute.cta")}
								<Download className="size-5" aria-hidden="true" />
							</a>
						</li>
						<li className="flex h-full flex-col items-start rounded-3xl border bg-card p-6 shadow-sm md:p-8">
							<FileText className="size-9 text-brand-navy" aria-hidden="true" />
							<h3 className="mt-5 text-xl font-bold">
								{t("documents.minutes.title")}
							</h3>
							<p className="mt-2 mb-8 text-muted-foreground">
								{t("documents.minutes.description")}
							</p>
							<MinutesRequest className={documentButton} />
						</li>
					</ul>
				</div>
			</section>

			<section className="border-t pt-20 md:pt-28">
				<div className="mx-auto max-w-6xl px-4">
					<SectionTitle
						title={t("history_title_line1")}
						highlight={t("history_title_line2")}
						inline
					/>
					<p className="mx-auto mt-8 max-w-3xl text-center text-lg leading-relaxed text-muted-foreground">
						{t.rich("history_intro", { br: () => <br /> })}
					</p>
				</div>
				<Timeline />
			</section>

			<section className="bg-brand-ink text-white">
				<div className="mx-auto max-w-6xl px-4 py-20 text-center md:py-24">
					<p className="font-heading text-4xl uppercase md:text-6xl">
						{t("to_be_continued")}
					</p>
					<p className="mx-auto mt-4 max-w-xl text-lg text-white/85">
						{t("closing_text")}
					</p>
					<Link
						href="/membership"
						className="group mt-10 inline-flex h-12 items-center justify-center gap-2 rounded-full bg-brand-lime px-7 font-bold text-brand-ink transition-colors hover:bg-white focus-visible:ring-4 focus-visible:ring-brand-lime/50 focus-visible:outline-none"
					>
						{t("closing_cta")}
						<ArrowRight
							className="size-5 transition-transform motion-safe:group-hover:translate-x-1"
							aria-hidden="true"
						/>
					</Link>
				</div>
			</section>
		</div>
	);
}
