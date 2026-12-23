import { ArrowRight } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { highlight } from "@/components/Highlight";
import { listTeaserPhotos } from "@/store/gallery";

export default async function GalleryTeaser() {
	const t = await getTranslations("Homepage.gallery");
	const photos = await listTeaserPhotos();

	if (photos.length === 0) return null;

	return (
		<section className="bg-slate-50 py-20 md:py-28">
			<div className="mx-auto max-w-6xl px-4">
				<div className="mb-12 flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-end">
					<div>
						<p className="text-sm font-semibold tracking-[0.18em] text-brand-navy uppercase">
							{t("eyebrow")}
						</p>
						<h2 className="mt-3 font-heading text-3xl uppercase md:text-4xl">
							{t.rich("title", { hl: highlight })}
						</h2>
					</div>
					<Link
						href="/foto"
						className="inline-flex shrink-0 items-center gap-1 rounded-sm font-semibold text-brand-navy underline-offset-4 hover:underline focus-visible:ring-2 focus-visible:ring-brand-navy focus-visible:ring-offset-4 focus-visible:outline-none"
					>
						{t("view_all")}
						<ArrowRight className="size-4" aria-hidden="true" />
					</Link>
				</div>

				<ul className="grid grid-cols-2 gap-2 sm:grid-cols-4 sm:gap-3">
					{photos.map(({ id, thumbUrl, album }) => (
						<li key={id}>
							<Link
								href={`/foto/${album.slug}`}
								className="group relative block aspect-square overflow-hidden rounded-xl bg-muted focus-visible:ring-4 focus-visible:ring-brand-navy/40 focus-visible:outline-none"
							>
								<Image
									src={thumbUrl}
									alt={t("photo_alt", { album: album.title })}
									fill
									// Never through the optimizer: see AlbumCard.
									unoptimized
									className="object-cover transition-transform duration-300 motion-safe:group-hover:scale-105"
								/>
							</Link>
						</li>
					))}
				</ul>
			</div>
		</section>
	);
}
