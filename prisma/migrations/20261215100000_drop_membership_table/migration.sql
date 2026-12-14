-- #190, contract step. Drops the `membership` table and
-- `user_membership.membershipId`, and makes `user_membership.type` required.
--
-- Apply only after the version without the `membership` model is deployed:
-- the expand version still selects `membershipId` and would fail once the
-- column is gone. The deployed version does not read either, and writes
-- `type` on every grant.

-- Rows granted by the pre-expand version before the catch-up backfill ran
-- may still lack a type: fill them with the expand migration's rule while
-- the `membership` table is still there. A row left NULL (no membership row
-- to read) makes SET NOT NULL fail, and the whole migration with it.
UPDATE "user_membership" um
SET "type" = CASE WHEN m."slug" = 'VIG' THEN 'FLYCARD' ELSE 'CLUB' END::"MembershipType"
FROM "membership" m
WHERE um."membershipId" = m."id" AND um."type" IS NULL;

-- DropForeignKey
ALTER TABLE "user_membership" DROP CONSTRAINT "user_membership_membershipId_fkey";

-- DropIndex
DROP INDEX "user_membership_userId_membershipId_key";

-- AlterTable
ALTER TABLE "user_membership" DROP COLUMN "membershipId",
ALTER COLUMN "type" SET NOT NULL;

-- DropTable
DROP TABLE "membership";
