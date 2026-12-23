import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";
import FormShell from "@/components/forms/form-shell";
import { NewsForm } from "@/components/forms/news-form";
import { constructMetadata, siteConfig } from "@/config/site";
import { getSessionUser } from "@/lib/session";

export const metadata = constructMetadata({
	title: `Nuova News - ${siteConfig.name}`,
	description: "Create a new news",
});

export default async function NewNewsPage() {
	const user = await getSessionUser();
	if (user?.role !== "ADMIN") notFound();

	const t = await getTranslations("NewNewsPage");
	return (
		<FormShell
			backHref="/news"
			backLabel={t("back")}
			eyebrow={t("eyebrow")}
			title={t("header_title")}
			description={t("header_description")}
		>
			<NewsForm />
		</FormShell>
	);
}
