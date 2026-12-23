import { Images } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { getFormatter, getTranslations } from "next-intl/server";
import type { AlbumListItem } from "@/store/gallery";

export default async function AlbumCard({ album }: { album: AlbumListItem }) {
	const t = await getTranslations("GalleryPage");
	const format = await getFormatter();

	return (
		<Link
			href={`/foto/${album.slug}`}
			className="group relative isolate flex aspect-4/3 flex-col justify-end overflow-hidden rounded-3xl bg-brand-ink p-6 text-white transition-shadow hover:shadow-xl focus-visible:ring-4 focus-visible:ring-brand-navy/40 focus-visible:outline-none"
		>
			{album.coverUrl && (
				<Image
					src={album.coverUrl}
					alt=""
					fill
					// Never through the optimizer: it would keep serving its own copy
					// for months after the photo is deleted.
					unoptimized
					className="-z-20 object-cover transition-transform duration-500 motion-safe:group-hover:scale-105"
				/>
			)}
			<div className="absolute inset-0 -z-10 bg-linear-to-t from-brand-ink/90 via-brand-ink/30 to-transparent" />

			{album.draft && (
				<span className="absolute top-4 right-4 rounded-full bg-amber-100 px-2 py-0.5 text-xs font-medium text-amber-800">
					{t("draft")}
				</span>
			)}
			<h3 className="font-heading text-xl leading-snug text-balance md:text-2xl">
				{album.title}
			</h3>
			<p className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-white/85">
				{album.date && (
					<span>
						{format.dateTime(album.date, {
							month: "long",
							year: "numeric",
							timeZone: "UTC",
						})}
					</span>
				)}
				<span className="inline-flex items-center gap-1.5">
					<Images className="size-4" aria-hidden="true" />
					{t("item_count", {
						photos: album.photoCount,
						videos: album.videoCount,
					})}
				</span>
			</p>
		</Link>
	);
}
