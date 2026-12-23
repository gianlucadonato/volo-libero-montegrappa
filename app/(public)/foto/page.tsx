import { getTranslations } from "next-intl/server";
import AlbumCard from "@/components/gallery/AlbumCard";
import CreateAlbumCard from "@/components/gallery/CreateAlbumCard";
import PhotoRemovalNote from "@/components/gallery/PhotoRemovalNote";
import { highlight, highlightOnDark } from "@/components/Highlight";
import PageBanner from "@/components/PageBanner";
import { ogImage } from "@/config/og-images";
import { constructMetadata, siteConfig } from "@/config/site";
import { getSessionUser } from "@/lib/session";
import { listAlbums } from "@/store/gallery";

export const dynamic = "force-dynamic";

export async function generateMetadata() {
	const t = await getTranslations("GalleryPage");
	return constructMetadata({
		title: `${t("header_title")} - ${siteConfig.name}`,
		description: t("meta_description"),
		image: ogImage("gallery"),
		path: "/foto",
	});
}

export default async function GalleryPage() {
	const t = await getTranslations("GalleryPage");
	const user = await getSessionUser();
	const isAdmin = user?.role === "ADMIN";
	const albums = await listAlbums({ includeDrafts: isAdmin });

	return (
		<div>
			<PageBanner
				title={highlightOnDark(t("header_title"))}
				subtitle={t("header_description")}
				image="/banners/gallery.webp"
			/>

			<section className="mx-auto max-w-6xl px-4 py-16 md:py-20">
				<h2 className="font-heading text-3xl uppercase md:text-4xl">
					{t.rich("albums_title", { hl: highlight })}
				</h2>
				{albums.length === 0 && !isAdmin ? (
					<p className="py-20 text-center text-lg text-muted-foreground">
						{t("no_albums")}
					</p>
				) : (
					<div className="mt-10 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
						{isAdmin && <CreateAlbumCard />}
						{albums.map((album) => (
							<AlbumCard key={album.id} album={album} />
						))}
					</div>
				)}
				<PhotoRemovalNote />
			</section>
		</div>
	);
}
