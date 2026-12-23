import { xcCategoryMetadata } from "@/lib/page-metadata";

// The leaderboard is a client component, so its metadata lives here.
export async function generateMetadata({
	params,
}: {
	params: Promise<{ category: string }>;
}) {
	const { category } = await params;
	return xcCategoryMetadata(
		"xc_leaderboard",
		category,
		`/xc/${category}/leaderboard`,
	);
}

export default function XcLeaderboardLayout({
	children,
}: {
	children: React.ReactNode;
}) {
	return children;
}
