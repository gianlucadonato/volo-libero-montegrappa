import { ArrowRight } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useTranslations } from "next-intl";
import BackgroundVideo from "@/components/BackgroundVideo";
import { PUBLIC_MEDIA_BASE_URL } from "@/config/constants";

export default function HeroVideo() {
	const t = useTranslations("Homepage.hero");

	return (
		<section className="relative isolate flex min-h-[calc(100svh-4.5rem)] items-end overflow-hidden bg-brand-ink text-white md:max-h-[920px]">
			<Image
				src="/bg-montegrappa.webp"
				alt=""
				fill
				priority
				sizes="100vw"
				className="-z-20 object-cover"
			/>
			<BackgroundVideo src={`${PUBLIC_MEDIA_BASE_URL}/videos/bg-video.mp4`} />
			{/* Darkens the bottom, where the text sits, and keeps the sky visible. */}
			<div className="absolute inset-0 -z-10 bg-linear-to-t from-brand-ink via-brand-ink/60 to-brand-ink/10" />
			<div className="absolute inset-0 -z-10 bg-linear-to-r from-brand-ink/70 to-transparent" />

			<div className="mx-auto w-full max-w-6xl px-4 pt-24 pb-16 md:pb-24">
				<div className="flex items-center gap-3">
					<Image
						src="/logo/LOGO_CLUB.png"
						alt=""
						width={56}
						height={56}
						className="size-12 rounded-xl bg-white p-1.5 md:size-14"
					/>
					<p className="text-sm font-semibold tracking-[0.18em] text-brand-lime uppercase">
						{t("eyebrow")}
					</p>
				</div>

				<h1 className="mt-6 max-w-4xl font-heading text-[clamp(2.25rem,10vw,6rem)] leading-[0.95] tracking-tight text-balance uppercase">
					Volo Libero <span className="text-brand-lime">Montegrappa</span>
				</h1>

				<p className="mt-6 max-w-2xl text-lg leading-relaxed text-white/85 md:text-xl">
					{t("tagline")}
				</p>

				<div className="mt-10 flex flex-col gap-3 sm:flex-row">
					<Link
						href="/membership"
						className="group inline-flex h-12 items-center justify-center gap-2 rounded-full bg-brand-lime px-7 font-bold text-brand-ink transition-colors hover:bg-white focus-visible:ring-4 focus-visible:ring-brand-lime/50 focus-visible:outline-none"
					>
						{t("cta_primary")}
						<ArrowRight
							className="size-5 transition-transform motion-safe:group-hover:translate-x-1"
							aria-hidden="true"
						/>
					</Link>
					<Link
						href="/area-volo"
						className="inline-flex h-12 items-center justify-center rounded-full border border-white/40 px-7 font-semibold backdrop-blur-sm transition-colors hover:border-white hover:bg-white/10 focus-visible:ring-4 focus-visible:ring-white/40 focus-visible:outline-none"
					>
						{t("cta_secondary")}
					</Link>
				</div>
			</div>
		</section>
	);
}
