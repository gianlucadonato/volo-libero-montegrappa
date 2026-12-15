import { ArrowRight } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { highlightOnDark } from "@/components/Highlight";

export default async function JoinSection() {
	const t = await getTranslations("Homepage");

	return (
		<section className="relative isolate overflow-hidden bg-brand-ink text-white">
			<Image
				src="/foto_di_gruppo_1.webp"
				alt={t("join.image_alt")}
				fill
				sizes="100vw"
				className="-z-20 object-cover object-top"
			/>
			<div className="absolute inset-0 -z-10 bg-linear-to-r from-brand-ink via-brand-ink/85 to-brand-ink/30" />

			<div className="mx-auto max-w-6xl px-4 py-24 md:py-32">
				<div className="max-w-xl">
					<p className="text-sm font-semibold tracking-[0.18em] text-brand-lime uppercase">
						{t("join.eyebrow")}
					</p>
					<h2 className="mt-3 font-heading text-4xl leading-tight uppercase md:text-6xl">
						{t.rich("join.title", { hl: highlightOnDark })}
					</h2>
					<p className="mt-6 text-lg leading-relaxed text-white/85">
						{t("join.description")}
					</p>
					<div className="mt-10 flex flex-col gap-3 sm:flex-row">
						<Link
							href="/membership"
							className="group inline-flex h-12 items-center justify-center gap-2 rounded-full bg-brand-lime px-7 font-bold text-brand-ink transition-colors hover:bg-white focus-visible:ring-4 focus-visible:ring-brand-lime/50 focus-visible:outline-none"
						>
							{t("join_the_club")}
							<ArrowRight
								className="size-5 transition-transform motion-safe:group-hover:translate-x-1"
								aria-hidden="true"
							/>
						</Link>
						<Link
							href="/events"
							className="inline-flex h-12 items-center justify-center rounded-full border border-white/40 px-7 font-semibold transition-colors hover:border-white hover:bg-white/10 focus-visible:ring-4 focus-visible:ring-white/40 focus-visible:outline-none"
						>
							{t("join.cta_secondary")}
						</Link>
					</div>
				</div>
			</div>
		</section>
	);
}
