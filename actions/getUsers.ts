import { prisma } from "@/lib/prisma";

/**
 * Every user, newest member id first, with all their memberships and payments.
 * Soft-deleted users are left out unless asked for: only the admin users table
 * shows them, to restore them.
 *
 * All memberships, not only the valid ones: the admin table tells new members
 * from renewals and lapsed ones, which needs the seasons before. `isSocio`
 * checks validity itself, so it reads the full list the same way.
 */
export default async function getUsers({
	includeDeleted = false,
}: {
	includeDeleted?: boolean;
} = {}) {
	return prisma.user.findMany({
		where: includeDeleted ? undefined : { deletedAt: null },
		orderBy: { memberId: "desc" },
		include: { payments: true, memberships: true },
	});
}

/**
 * The newest season, up to `upTo`, that has at least one club membership.
 * Null when there is none.
 */
export async function newestMembershipYear(
	upTo: number,
): Promise<number | null> {
	const newest = await prisma.userMembership.findFirst({
		where: { type: "CLUB", year: { lte: upTo } },
		orderBy: { year: "desc" },
		select: { year: true },
	});
	return newest?.year ?? null;
}
