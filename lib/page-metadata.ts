import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { type OgImageName, ogImage } from "@/config/og-images";
import { constructMetadata, siteConfig } from "@/config/site";
import type it from "@/messages/it.json";

export type MetadataPage = keyof (typeof it)["Metadata"];

/**
 * Title, description and link-preview image of a public page, from its
 * `Metadata.<page>` messages and the photo of its banner.
 */
export async function pageMetadata(
	page: MetadataPage,
	{
		path,
		image,
		values,
	}: {
		path: string;
		image?: OgImageName;
		// For messages with placeholders, e.g. {category}.
		values?: Record<string, string>;
	},
): Promise<Metadata> {
	const t = await getTranslations("Metadata");
	const title = t(`${page}.title`, values);
	return constructMetadata({
		title: page === "home" ? title : `${title} - ${siteConfig.name}`,
		description: t(`${page}.description`, values),
		image: image && ogImage(image),
		path,
	});
}

const XC_CATEGORIES = new Set(["basic", "intermediate", "advanced"]);

/**
 * An XC category page or its leaderboard, named after the category. An unknown
 * category gets the XC landing's metadata (the page itself answers 404).
 */
export async function xcCategoryMetadata(
	page: "xc_category" | "xc_leaderboard",
	category: string,
	path: string,
): Promise<Metadata> {
	if (!XC_CATEGORIES.has(category)) {
		return pageMetadata("xc", { path: "/xc", image: "xc" });
	}
	const t = await getTranslations("XcCategoryPage.categories");
	return pageMetadata(page, {
		path,
		image: "xc",
		values: {
			category: t(`${category as "basic" | "intermediate" | "advanced"}.title`),
		},
	});
}
