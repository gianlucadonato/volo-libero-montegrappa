import { validMembershipWhere } from "@/lib/membership-year";
import { prisma } from "@/lib/prisma";

export default async function getUsers() {
	const users = await prisma.user.findMany({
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
