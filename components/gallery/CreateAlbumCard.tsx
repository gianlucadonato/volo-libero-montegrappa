import { Plus } from "lucide-react";
import Link from "next/link";
import { getTranslations } from "next-intl/server";

/** The dashed "new album" card admins see first in the gallery. */
export default async function CreateAlbumCard() {
	const t = await getTranslations("GalleryPage");
	return (
		<Link
			href="/foto/new"
			className="flex aspect-4/3 flex-col items-center justify-center gap-3 rounded-3xl border-2 border-dashed border-gray-300 bg-gray-50/50 text-gray-500 transition-colors hover:border-brand-navy hover:text-brand-navy focus-visible:ring-4 focus-visible:ring-brand-navy/40 focus-visible:outline-none"
		>
			<Plus className="size-8" aria-hidden="true" />
			<span className="text-lg font-semibold">{t("add_album")}</span>
		</Link>
	);
}
