import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";
import FormShell from "@/components/forms/form-shell";
import { NewsForm } from "@/components/forms/news-form";
import { constructMetadata, siteConfig } from "@/config/site";
import { getSessionUser } from "@/lib/session";
import { getNewsBySlug } from "@/store/news";

export const metadata = constructMetadata({
	title: `Modifica News - ${siteConfig.name}`,
	description: "Edit a news",
});

export const dynamic = "force-dynamic";

export default async function EditNewsPage({
	params,
}: {
	params: Promise<{ slug: string }>;
}) {
	const user = await getSessionUser();
	if (user?.role !== "ADMIN") notFound();

	const { slug } = await params;
	const news = await getNewsBySlug(slug);
	if (!news) notFound();

	const t = await getTranslations("NewNewsPage");
	return (
		<FormShell
			backHref={`/news/${news.slug}`}
			backLabel={t("back_to_article")}
			eyebrow={t("eyebrow")}
			title={t("header_title_edit")}
			description={news.title}
		>
			<NewsForm news={news} />
		</FormShell>
	);
}
