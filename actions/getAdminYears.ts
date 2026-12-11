import { membershipYearOnSale } from "@/lib/membership-sale";
import { prisma } from "@/lib/prisma";

/**
 * The years the dashboard can be switched to, newest first.
 *
 * A year is a membership year: the memberships sold for it and the payments
 * made for it (`payment.year`), whenever they were paid. Derived rather than
 * listed, so a new year appears on its own once something is sold for it. The
 * year on sale is always included, even before it has any data of its own, so
 * the dashboard never opens on a year that is missing from its own selector.
 */
export default async function getAdminYears(): Promise<number[]> {
	const [membershipYears, paymentYears] = await Promise.all([
		prisma.userMembership.findMany({
			distinct: ["year"],
			select: { year: true },
		}),
		prisma.payment.findMany({ distinct: ["year"], select: { year: true } }),
	]);

	const years = new Set<number>([membershipYearOnSale()]);
	for (const { year } of [...membershipYears, ...paymentYears]) {
		if (year !== null) years.add(year);
	}
	return [...years].sort((a, b) => b - a);
}
