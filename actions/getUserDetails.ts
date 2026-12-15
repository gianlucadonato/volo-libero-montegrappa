import { prisma } from "@/lib/prisma";
import { getSessionUser } from "@/lib/session";

export default async function getUserDetails() {
	const sessionUser = await getSessionUser();
	if (!sessionUser) {
		return undefined;
	}
	const user = await prisma.user.findUnique({
		where: {
			id: sessionUser.id,
		},
		include: {
			payments: {
				orderBy: { createdAt: "desc" },
			},
			// Each membership with the Flycard coupon it came with: the profile
			// shows the coupon of the card being looked at, not every code the
			// user holds.
			memberships: {
				orderBy: [{ year: "desc" }, { type: "asc" }],
				include: { coupon: true },
			},
		},
	});

	return user;
}
