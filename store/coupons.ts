import "server-only";

import { prisma } from "@/lib/prisma";
import type { Prisma } from "@/prisma/generated/client";

type Db = Prisma.TransactionClient | typeof prisma;

/**
 * The last day any Flycard coupon of `year` is valid, or null when none is
 * loaded or they carry no end date. See `lib/flycard-coupon.ts`.
 */
export async function couponDeadline(
	year: number,
	db: Db = prisma,
): Promise<Date | null> {
	const { _max } = await db.coupon.aggregate({
		where: { year, type: "socio" },
		_max: { validUntil: true },
	});
	return _max.validUntil;
}

/** `couponDeadline` for several years at once, keyed by year. */
export async function couponDeadlines(
	years: number[],
): Promise<Record<number, Date | null>> {
	if (!years.length) return {};
	const rows = await prisma.coupon.groupBy({
		by: ["year"],
		where: { year: { in: years }, type: "socio" },
		_max: { validUntil: true },
	});
	return Object.fromEntries(rows.map((r) => [r.year, r._max.validUntil]));
}
