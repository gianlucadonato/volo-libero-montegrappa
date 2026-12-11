import { membershipYearOnSale } from "@/lib/membership-sale";
import { isMembershipValid } from "@/lib/membership-year";
import { prisma } from "@/lib/prisma";

const FLYCARD_DESCRIPTION = "Flycard Vivere il Grappa 2025";

export interface MembershipVerification {
	firstName: string;
	lastName: string;
	memberId: number;
	sinceYear: number;
	currentYear: number;
	isActive: boolean;
	years: number[];
}

/**
 * Public, minimal membership lookup used by the QR verification page
 * (`/verify/[id]`). Exposes only non-sensitive data: name, member number,
 * enrolment years and whether the current-year card is active. Soft-deleted
 * users are excluded.
 */
export default async function getMembershipVerification(
	userId: string,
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
					status: true,
					validFrom: true,
					validUntil: true,
					description: true,
				},
			},
		},
	});

	if (!user) return null;

	const memberships = user.memberships.filter(
		(m) => m.description !== FLYCARD_DESCRIPTION,
	);

	// The newest membership valid today. Once the next year is on sale that can
	// be last year's card, still valid until 31 December, or an early renewal.
	const current = memberships.find((m) => isMembershipValid(m));
	const isActive = Boolean(current);

	const years = Array.from(new Set(memberships.map((m) => m.year))).sort(
		(a, b) => b - a,
	);

	return {
		firstName: user.firstName,
		lastName: user.lastName,
		memberId: user.memberId,
		sinceYear: user.createdAt.getFullYear(),
		currentYear: current?.year ?? membershipYearOnSale(),
		isActive,
		years,
	};
}
