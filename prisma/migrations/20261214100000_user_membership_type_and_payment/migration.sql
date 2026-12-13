-- #190 / #185, expand step. A membership is defined by its year and type
-- alone, and points at the payment that bought it, so the `membership` table
-- is no longer read. It is dropped, with `membershipId`, by the contract
-- migration once this version is live.
--
-- `type` stays nullable for now: the version still running when this is
-- applied inserts rows without it. The contract migration fills in anything
-- inserted in between and makes it NOT NULL.

CREATE TYPE "MembershipType" AS ENUM ('CLUB', 'FLYCARD');

ALTER TABLE "user_membership" ADD COLUMN "payment_id" TEXT,
ADD COLUMN "type" "MembershipType",
ALTER COLUMN "membershipId" DROP NOT NULL;

-- Only 2025 sold the Flycard as a membership (slug VIG); every other row is
-- the club membership.
UPDATE "user_membership" um
SET "type" = CASE WHEN m."slug" = 'VIG' THEN 'FLYCARD' ELSE 'CLUB' END::"MembershipType"
FROM "membership" m
WHERE um."membershipId" = m."id";

-- One payment per user and year, and one club row per user and year (checked
-- on production before writing this), so the match is exact. 2025 Flycard
-- rows were paid by the same payment as the club row: they stay unlinked.
UPDATE "user_membership" um
SET "payment_id" = p."id"
FROM "payment" p
WHERE um."type" = 'CLUB'
	AND p."userId" = um."userId"
	AND p."year" = um."year"
	AND (SELECT count(*) FROM "payment" p2 WHERE p2."userId" = um."userId" AND p2."year" = um."year") = 1;

CREATE UNIQUE INDEX "user_membership_payment_id_key" ON "user_membership"("payment_id");
CREATE UNIQUE INDEX "user_membership_userId_year_type_key" ON "user_membership"("userId", "year", "type");

ALTER TABLE "user_membership" DROP CONSTRAINT "user_membership_membershipId_fkey";
ALTER TABLE "user_membership" ADD CONSTRAINT "user_membership_membershipId_fkey" FOREIGN KEY ("membershipId") REFERENCES "membership"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "user_membership" ADD CONSTRAINT "user_membership_payment_id_fkey" FOREIGN KEY ("payment_id") REFERENCES "payment"("id") ON DELETE SET NULL ON UPDATE CASCADE;
