import { getTranslations } from "next-intl/server";
import { DashboardHeader } from "@/components/dashboard/header";
import { Skeleton } from "@/components/ui/skeleton";

export default async function AdminPanelLoading() {
	const t = await getTranslations("AdminPage");
	return (
		<div className="container mt-10 space-y-10">
			<DashboardHeader
				heading={t("header_title")}
				text={t("header_description")}
			>
				{/* Shaped like the year selector: the header is real here, so leaving
				    this out makes the row jump once the page resolves. */}
				<Skeleton className="h-10 w-36 rounded-md" />
			</DashboardHeader>
			<div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
				{[0, 1, 2, 3].map((i) => (
					<Skeleton key={i} className="h-36 w-full rounded-2xl" />
				))}
			</div>
			<div className="grid gap-4 lg:grid-cols-3">
				<Skeleton className="h-96 w-full rounded-2xl lg:col-span-2" />
				<Skeleton className="h-96 w-full rounded-2xl" />
			</div>
			<div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
				{[0, 1, 2, 3].map((i) => (
					<Skeleton key={i} className="h-64 w-full rounded-2xl" />
				))}
			</div>
		</div>
	);
}
