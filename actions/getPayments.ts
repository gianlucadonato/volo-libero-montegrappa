import { prisma } from "@/lib/prisma";

/**
 * Payments, newest first, optionally only those for one membership year
 * (`payment.year`). Called without a year it returns every payment, which is
 * what the payments table wants; the dashboard passes the year it shows.
 */
export default async function getPayments({ year }: { year?: number } = {}) {
	return prisma.payment.findMany({
		where: year === undefined ? undefined : { year },
		orderBy: { createdAt: "desc" },
		include: { user: true, creator: true },
	});
}

/** The newest membership year, up to `upTo`, that has at least one payment. */
export async function newestPaymentYear(upTo: number): Promise<number | null> {
	const newest = await prisma.payment.findFirst({
		where: { year: { lte: upTo } },
		orderBy: { year: "desc" },
		select: { year: true },
	});
	return newest?.year ?? null;
}
