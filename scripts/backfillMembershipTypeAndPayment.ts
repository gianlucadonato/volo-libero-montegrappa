/**
 * Catch-up for the #190 expand migration
 * (20261214100000_user_membership_type_and_payment).
 *
 * The migration backfills `user_membership.type` and `payment_id`, but it runs
 * before the new version is deployed: a membership granted by the old version
 * in between (an admin payment, or a card session paid earlier) has neither,
 * and the new lookups by (userId, year, type) would miss it. Run this right
 * after the deploy:
 *
 *   pnpm prod --yes tsx scripts/backfillMembershipTypeAndPayment.ts
 *
 * Idempotent: it only fills in rows that are still empty, with the same rules
 * as the migration, then reports anything it could not fill.
 */
import { prisma } from "@/lib/prisma";

async function main() {
	const typed = await prisma.$executeRaw`
		UPDATE "user_membership" um
		SET "type" = CASE WHEN m."slug" = 'VIG' THEN 'FLYCARD' ELSE 'CLUB' END::"MembershipType"
		FROM "membership" m
		WHERE um."membershipId" = m."id" AND um."type" IS NULL`;

	const linked = await prisma.$executeRaw`
		UPDATE "user_membership" um
		SET "payment_id" = p."id"
		FROM "payment" p
		WHERE um."type" = 'CLUB'
			AND um."payment_id" IS NULL
			AND p."userId" = um."userId"
			AND p."year" = um."year"
			AND (SELECT count(*) FROM "payment" p2 WHERE p2."userId" = um."userId" AND p2."year" = um."year") = 1
			AND NOT EXISTS (SELECT 1 FROM "user_membership" u2 WHERE u2."payment_id" = p."id")`;

	const left = await prisma.$queryRaw<
		{ id: number; userId: string; year: number; type: string | null }[]
	>`
		SELECT id, "userId", year, type FROM "user_membership"
		WHERE "type" IS NULL OR ("type" = 'CLUB' AND "payment_id" IS NULL)`;

	console.log(`type filled in: ${typed}, payment linked: ${linked}`);
	if (left.length > 0) {
		console.log("Still to check by hand:");
		console.table(left);
		process.exitCode = 1;
	} else {
		console.log(
			"Every membership has a type, and every club membership its payment.",
		);
	}
}

main().finally(() => prisma.$disconnect());
