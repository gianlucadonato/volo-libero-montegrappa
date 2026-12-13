import { prisma } from "@/lib/prisma";

export default async function getUserMembership({
	userId,
	year,
}: {
	userId?: string;
	year: number;
}) {
	if (!userId) return null;
	return prisma.userMembership.findUnique({
		where: { userId_year_type: { userId, year, type: "CLUB" } },
	});
}
