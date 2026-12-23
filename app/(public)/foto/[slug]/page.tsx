import { ChevronLeft, Pencil } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getFormatter, getTranslations } from "next-intl/server";
import PhotoGrid from "@/components/gallery/PhotoGrid";
import PhotoRemovalNote from "@/components/gallery/PhotoRemovalNote";
import { buttonVariants } from "@/components/ui/button";
import { ogImage } from "@/config/og-images";
import { constructMetadata, siteConfig } from "@/config/site";
import { getSessionUser } from "@/lib/session";
import { getAlbumBySlug } from "@/store/gallery";

type Params = Promise<{ slug: string }>;

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Params }) {
	const { slug } = await params;
	const t = await getTranslations("GalleryPage");
	const album = await getAlbumBySlug(slug);
	if (!album) {
		return constructMetadata({
			title: `${t("header_title")} - ${siteConfig.name}`,
		});
	}
	return constructMetadata({
		title: `${album.title} - ${siteConfig.name}`,
		description: album.description || t("meta_description"),
		image: album.coverUrl || ogImage("gallery"),
		path: `/foto/${album.slug}`,
	});
}

export default async function AlbumPage({ params }: { params: Params }) {
	const { slug } = await params;
	const t = await getTranslations("GalleryPage");
	const format = await getFormatter();
	const user = await getSessionUser();
	// Admins can open drafts to check them before publishing.
	const isAdmin = user?.role === "ADMIN";
	const album = await getAlbumBySlug(slug, { includeDrafts: isAdmin });
	if (!album) notFound();
	const videos = album.photos.filter(({ videoUrl }) => videoUrl).length;

	return (
		<div className="mx-auto max-w-6xl px-4 py-10 md:py-14">
			<div className="flex items-center justify-between gap-4">
				<Link
					href="/foto"
					className="inline-flex items-center gap-1 rounded-sm text-sm font-semibold text-brand-navy underline-offset-4 hover:underline focus-visible:ring-2 focus-visible:ring-brand-navy focus-visible:ring-offset-4 focus-visible:outline-none"
				>
					<ChevronLeft className="size-4" aria-hidden="true" />
					{t("back_to_albums")}
				</Link>
				{isAdmin && (
					<Link
						href={`/foto/${album.slug}/edit`}
						className={buttonVariants({ variant: "outline", size: "sm" })}
					>
						<Pencil className="mr-2 size-4" aria-hidden="true" />
						{t("edit_album")}
					</Link>
				)}
			</div>

			{album.draft && (
				<p className="mt-6 rounded-md bg-amber-50 px-4 py-3 text-sm text-amber-800">
					{t("draft_notice")}
				</p>
			)}

			<header className="mt-6 mb-10">
				<h1 className="font-heading text-3xl leading-tight text-balance uppercase md:text-5xl">
					{album.title}
				</h1>
				<p className="mt-3 text-muted-foreground">
					{album.date &&
						`${format.dateTime(album.date, {
							month: "long",
							year: "numeric",
							timeZone: "UTC",
						})} · `}
					{t("item_count", {
						photos: album.photos.length - videos,
						videos,
					})}
				</p>
				{album.description && (
					<p className="mt-4 max-w-2xl text-lg leading-relaxed whitespace-pre-line">
						{album.description}
					</p>
				)}
			</header>

			{album.photos.length === 0 ? (
				<p className="py-20 text-center text-lg text-muted-foreground">
					{t("no_photos")}
				</p>
			) : (
				<PhotoGrid title={album.title} photos={album.photos} />
			)}
			<PhotoRemovalNote />
		</div>
	);
}
