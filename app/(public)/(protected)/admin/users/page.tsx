import { getTranslations } from "next-intl/server";
import { z } from "zod";
import getAdminYears from "@/actions/getAdminYears";
import getUsers, { newestMembershipYear } from "@/actions/getUsers";
import UsersList from "@/components/admin/UsersList";
import { DashboardHeader } from "@/components/dashboard/header";
import { YearSelect } from "@/components/dashboard/year-select";
import { constructMetadata, siteConfig } from "@/config/site";
import { membershipYearOnSale } from "@/lib/membership-sale";

export const metadata = constructMetadata({
	title: `Users - ${siteConfig.name}`,
	description: "List all users.",
});

const YearSchema = z.coerce.number().int();

export default async function AdminUsersPage({
	searchParams,
}: {
	searchParams: Promise<{ year?: string }>;
}) {
	const t = await getTranslations("AdminUsersPage");
	const yearOnSale = membershipYearOnSale();
	const [allUsers, years] = await Promise.all([
		getUsers({ includeDeleted: true }),
		getAdminYears(),
	]);

	// The season the membership column and filter talk about. A missing,
	// malformed or unknown year falls back to the year on sale, unless nobody
	// holds a membership for it yet (sales not open): then the newest season
	// with members, so the table does not open on "non socio" for everyone.
	const parsed = YearSchema.safeParse((await searchParams).year);
	const season =
		parsed.success && years.includes(parsed.data)
			? parsed.data
			: ((await newestMembershipYear(yearOnSale)) ?? yearOnSale);

	return (
		<div className="container mt-10">
			<DashboardHeader
				heading={t("header_title")}
				text={t("header_description")}
			>
				<YearSelect year={season} years={years} path="/admin/users" />
			</DashboardHeader>
			<div className="mt-4 flex flex-col gap-5">
				<UsersList data={allUsers} season={season} yearOnSale={yearOnSale} />
			</div>
		</div>
	);
}
