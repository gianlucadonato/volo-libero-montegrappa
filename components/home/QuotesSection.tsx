import Image from "next/image";
import { getTranslations } from "next-intl/server";
import QuoteCarousel from "@/components/home/QuoteCarousel";

const quotes = ["leonardo", "bach", "sepulveda", "anonymous"] as const;

export default async function QuotesSection() {
	const t = await getTranslations("Homepage.quotes");

	return (
		<section
			aria-label={t("label")}
			className="relative isolate overflow-hidden bg-brand-ink text-white"
		>
			<Image
				src="/banners/quotes.webp"
				alt=""
				fill
				sizes="100vw"
				className="-z-20 object-cover"
			/>
			<div className="absolute inset-0 -z-10 bg-brand-ink/70" />

			<div className="mx-auto max-w-4xl px-4 py-20 md:py-28">
				<QuoteCarousel
					quotes={quotes.map((key) => ({
						key,
						text: t(`items.${key}.text`),
						author: t(`items.${key}.author`),
					}))}
				/>
			</div>
		</section>
	);
}
