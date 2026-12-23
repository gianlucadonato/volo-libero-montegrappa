import { xcCategoryMetadata } from "@/lib/page-metadata";

// The category page is a client component, so its metadata lives here.
export async function generateMetadata({
	params,
}: {
	params: Promise<{ category: string }>;
}) {
	const { category } = await params;
	return xcCategoryMetadata("xc_category", category, `/xc/${category}`);
}

export default function XcCategoryLayout({
	children,
}: {
	children: React.ReactNode;
}) {
	return children;
}
