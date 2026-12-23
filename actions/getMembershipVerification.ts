import { membershipYearOnSale } from "@/lib/membership-sale";
import { isMembershipValid } from "@/lib/membership-year";
import { prisma } from "@/lib/prisma";

export interface MembershipVerification {
	firstName: string;
	lastName: string;
	memberId: number;
	sinceYear: number;
	/** The card year the page reports on. */
	currentYear: number;
	/**
	 * That card's state: `expired` when the member held it and it is over,
	 * `inactive` when they never held it.
	 */
	status: "active" | "expired" | "inactive";
	years: number[];
}

/**
 * Public, minimal membership lookup used by the QR verification page
 * (`/verify/[id]`). Exposes only non-sensitive data: name, member number,
 * enrolment years and the state of one card. Soft-deleted users are excluded.
 *
 * With `year` (the QR of each card carries its own year) it reports on that
 * card, so an old card reads as expired even if the member has renewed since.
 * Without it (QR codes from before cards carried a year) it reports on the
 * member's current card.
 */
export default async function getMembershipVerification(
	userId: string,
	year?: number,
): Promise<MembershipVerification | null> {
	const user = await prisma.user.findFirst({
		where: { id: userId, deletedAt: null },
		select: {
			firstName: true,
			lastName: true,
			memberId: true,
			createdAt: true,
			memberships: {
				orderBy: { year: "desc" },
				select: {
					year: true,
					validFrom: true,
					validUntil: true,
					type: true,
				},
			},
		},
	});

	if (!user) return null;

	const memberships = user.memberships.filter(
		// 2025 sold the Flycard as a membership: not a club card.
		(m) => m.type !== "FLYCARD",
	);

	// Without a year: the newest membership valid today. Once the next year is
	// on sale that can be last year's card, still valid until 31 December, or
	// an early renewal.
	const card =
		year === undefined
			? memberships.find((m) => isMembershipValid(m))
			: memberships.find((m) => m.year === year);
	const status = !card
		? "inactive"
		: isMembershipValid(card)
			? "active"
			: "expired";

	const years = Array.from(new Set(memberships.map((m) => m.year))).sort(
		(a, b) => b - a,
	);

	return {
		firstName: user.firstName,
		lastName: user.lastName,
		memberId: user.memberId,
		sinceYear: user.createdAt.getFullYear(),
		currentYear: year ?? card?.year ?? membershipYearOnSale(),
		status,
		years,
	};
}
