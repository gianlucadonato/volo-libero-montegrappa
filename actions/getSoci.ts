import { profileDateFields } from "@/lib/italian-date";
import { validMembershipWhere } from "@/lib/membership-year";
import { prisma } from "@/lib/prisma";
import { UserSchema } from "@/schemas";

/** Everyone holding a membership valid right now, once each. */
export default async function getSoci() {
	const where = validMembershipWhere();
	const users = await prisma.user.findMany({
		where: { memberships: { some: where } },
		include: {
			memberships: { where, orderBy: { createdAt: "desc" }, take: 1 },
		},
		orderBy: { lastName: "asc" },
	});
	return users.map(({ memberships, ...user }) =>
		UserSchema.parse({
			...user,
			// The API keeps its dd/mm/yyyy fields (#189).
			...profileDateFields(user),
			registeredAt: memberships[0].createdAt.toISOString(),
		}),
	);
}
