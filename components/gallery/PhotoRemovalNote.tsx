import { getTranslations } from "next-intl/server";
import { SECRETARY_EMAIL } from "@/config/constants";

/** Who to write to for having a photo taken down. */
export default async function PhotoRemovalNote() {
	const t = await getTranslations("GalleryPage");

	return (
		<p className="mt-16 text-center text-sm text-muted-foreground">
			{t.rich("removal", {
				email: SECRETARY_EMAIL,
				mail: (chunks) => (
					<a
						href={`mailto:${SECRETARY_EMAIL}`}
						className="font-semibold text-brand-navy underline-offset-4 hover:underline"
					>
						{chunks}
					</a>
				),
			})}
		</p>
	);
}
