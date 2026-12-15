import { ArrowRight, MountainSnow, Route, Wind } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { highlight } from "@/components/Highlight";

const highlights = [
	{ key: "takeoffs", icon: MountainSnow },
	{ key: "wind", icon: Wind },
	{ key: "xc", icon: Route },
] as const;

export default async function AboutSection() {
	const t = await getTranslations("Homepage.about");

	return (
		<section className="py-20 md:py-28">
			<div className="mx-auto grid max-w-6xl gap-14 px-4 lg:grid-cols-2 lg:items-center lg:gap-20">
				<div>
					<p className="text-sm font-semibold tracking-[0.18em] text-brand-navy uppercase">
						{t("eyebrow")}
					</p>
					<h2 className="mt-3 font-heading text-3xl leading-tight text-balance uppercase md:text-4xl">
						{t.rich("title", { hl: highlight })}
					</h2>
					<p className="mt-6 text-base leading-relaxed text-muted-foreground md:text-lg">
						{t("description")}
					</p>

					<ul className="mt-10 space-y-6">
						{highlights.map(({ key, icon: Icon }) => (
							<li key={key} className="flex gap-4">
								<span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-brand-navy/10 text-brand-navy">
									<Icon className="size-5" aria-hidden="true" />
								</span>
								<div>
									<p className="font-semibold">
										{t(`highlights.${key}.title`)}
									</p>
									<p className="text-sm text-muted-foreground">
										{t(`highlights.${key}.description`)}
									</p>
								</div>
							</li>
						))}
					</ul>

					<Link
						href="/club"
						className="group mt-10 inline-flex items-center gap-2 rounded-sm font-semibold text-brand-navy underline-offset-4 hover:underline focus-visible:ring-2 focus-visible:ring-brand-navy focus-visible:ring-offset-4 focus-visible:outline-none"
					>
						{t("history_link")}
						<ArrowRight
							className="size-4 transition-transform motion-safe:group-hover:translate-x-1"
							aria-hidden="true"
						/>
					</Link>
				</div>

				<div className="relative mx-2 sm:mx-6 lg:ml-0 lg:mr-5">
					{/* Offset lime frame, the club's photo signature. */}
					<div
						className="absolute inset-0 translate-x-3 translate-y-3 rounded-3xl border-4 border-brand-lime sm:translate-x-5 sm:translate-y-5"
						aria-hidden="true"
					/>
					<div className="relative aspect-4/5 overflow-hidden rounded-3xl bg-muted shadow-xl sm:aspect-square lg:aspect-4/5">
						<Image
							src="/home/home3.jpg"
							alt={t("image_alt")}
							fill
							sizes="(max-width: 1024px) 100vw, 50vw"
							className="object-cover"
						/>
					</div>
					<div className="absolute -bottom-6 -left-2 rounded-2xl bg-brand-ink px-6 py-4 text-white shadow-xl sm:-left-6">
						<p className="text-xs font-semibold tracking-[0.18em] text-brand-lime uppercase">
							{t("since")}
						</p>
						<p className="font-heading text-4xl leading-none">1979</p>
					</div>
				</div>
			</div>
		</section>
	);
}
