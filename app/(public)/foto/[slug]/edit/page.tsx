import Link from "next/link";
import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { DashboardHeader } from "@/components/dashboard/header";
import { AlbumForm } from "@/components/forms/album-form";
import DeleteAlbumButton from "@/components/gallery/DeleteAlbumButton";
import PhotoManager from "@/components/gallery/PhotoManager";
import { buttonVariants } from "@/components/ui/button";
import { constructMetadata, siteConfig } from "@/config/site";
import { getSessionUser } from "@/lib/session";
import { getAlbumBySlug } from "@/store/gallery";

export const metadata = constructMetadata({
	title: `Modifica album - ${siteConfig.name}`,
	noIndex: true,
});

export const dynamic = "force-dynamic";

export default async function EditAlbumPage({
	params,
}: {
	params: Promise<{ slug: string }>;
}) {
	const user = await getSessionUser();
	if (user?.role !== "ADMIN") notFound();

	const { slug } = await params;
	const album = await getAlbumBySlug(slug, { includeDrafts: true });
	if (!album) notFound();

	const t = await getTranslations("GalleryAdmin");
	return (
		<div className="container mx-auto mt-10 mb-16 max-w-4xl px-4">
			<DashboardHeader heading={t("edit_title")} text={t("edit_description")} />
			<div className="mt-4 flex flex-wrap gap-2">
				<Link
					href={`/foto/${album.slug}`}
					className={buttonVariants({ variant: "outline", size: "sm" })}
				>
					{t("view")}
				</Link>
				<DeleteAlbumButton id={album.id} />
			</div>
			<div className="mt-6 mb-12">
				<AlbumForm album={album} />
			</div>
			<PhotoManager
				albumId={album.id}
				initialPhotos={album.photos}
				initialCoverId={album.coverPhotoId}
			/>
		</div>
	);
}
