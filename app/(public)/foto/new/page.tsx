import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { DashboardHeader } from "@/components/dashboard/header";
import { AlbumForm } from "@/components/forms/album-form";
import { constructMetadata, siteConfig } from "@/config/site";
import { getSessionUser } from "@/lib/session";

export const metadata = constructMetadata({
	title: `Nuovo album - ${siteConfig.name}`,
	noIndex: true,
});

export default async function NewAlbumPage() {
	const user = await getSessionUser();
	if (user?.role !== "ADMIN") notFound();

	const t = await getTranslations("GalleryAdmin");
	return (
		<div className="container mx-auto mt-10 mb-16 max-w-4xl px-4">
			<DashboardHeader heading={t("new_title")} text={t("new_description")} />
			<div className="mt-6">
				<AlbumForm />
			</div>
		</div>
	);
}
