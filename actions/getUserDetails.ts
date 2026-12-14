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
			memberships: {
				orderBy: [{ year: "desc" }, { type: "asc" }],
			},
			coupons: {
				orderBy: { year: "desc" },
			},
		},
	});

	return user;
}
