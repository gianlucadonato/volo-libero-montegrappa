import { validMembershipWhere } from "@/lib/membership-year";
import { prisma } from "@/lib/prisma";

/**
 * Every user, newest member id first. Soft-deleted users are left out unless
 * asked for: only the admin users table shows them, to restore them.
 */
export default async function getUsers({
	includeDeleted = false,
}: {
	includeDeleted?: boolean;
} = {}) {
	const users = await prisma.user.findMany({
		where: includeDeleted ? undefined : { deletedAt: null },
		orderBy: { memberId: "desc" },
		include: {
			payments: true,
			// The memberships valid now, which is what the admin table and
			// `isSocio` look at.
			memberships: { where: validMembershipWhere() },
		},
	});
	return users;
}
