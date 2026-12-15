import { getTranslations } from "next-intl/server";
import { z } from "zod";
import getAdminYears from "@/actions/getAdminYears";
import getPayments, { newestPaymentYear } from "@/actions/getPayments";
import PaymentsList from "@/components/admin/PaymentsList";
import { DashboardHeader } from "@/components/dashboard/header";
import { YearSelect } from "@/components/dashboard/year-select";
import { constructMetadata, siteConfig } from "@/config/site";
import { membershipYearOnSale } from "@/lib/membership-sale";

export const metadata = constructMetadata({
	title: `Payments - ${siteConfig.name}`,
	description: "List all payments.",
});

const YearSchema = z.coerce.number().int();

async function defaultPaymentsYear(): Promise<number> {
	const onSale = membershipYearOnSale();
	return (await newestPaymentYear(onSale)) ?? onSale;
}

export default async function PaymentsPage({
	searchParams,
}: {
	searchParams: Promise<{ year?: string }>;
}) {
	const t = await getTranslations("PaymentsPage");
	const years = await getAdminYears();

	// A missing, malformed or unknown year falls back to the year on sale, like
	// the dashboard, unless nothing has been paid for it yet (sales not open):
	// then the newest year with payments, so the page does not open on an empty
	// table. `all` lists every payment, as the page used to.
	const requested = (await searchParams).year;
	const parsed = YearSchema.safeParse(requested);
	const year: number | "all" =
		requested === "all"
			? "all"
			: parsed.success && years.includes(parsed.data)
				? parsed.data
				: await defaultPaymentsYear();

	const payments = await getPayments(year === "all" ? {} : { year });

	return (
		<div className="container mt-10">
			<DashboardHeader
				heading={t("header_title")}
				text={t("header_description")}
			>
				<YearSelect
					year={year}
					years={years}
					path="/admin/payments"
					allLabel={t("all_years")}
				/>
			</DashboardHeader>
			<div className="mt-4 flex flex-col gap-5">
				<PaymentsList data={payments} year={year} />
			</div>
		</div>
	);
}
