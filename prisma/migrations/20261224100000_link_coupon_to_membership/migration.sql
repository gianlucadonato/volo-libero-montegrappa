-- Links each Flycard coupon to the membership it was handed out with, instead
-- of only to the user. `userId` stays: it marks a code as taken.

-- AlterTable
ALTER TABLE "coupon" ADD COLUMN     "membership_id" INTEGER;

-- CreateIndex
CREATE UNIQUE INDEX "coupon_membership_id_key" ON "coupon"("membership_id");

-- AddForeignKey
ALTER TABLE "coupon" ADD CONSTRAINT "coupon_membership_id_fkey" FOREIGN KEY ("membership_id") REFERENCES "user_membership"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- Backfill: each club membership gets the earliest coupon its user holds for
-- that year. A couple of users received more than one code before claims were
-- deduplicated; the extra codes stay assigned to the user (they may have been
-- used) but belong to no membership. Safe to run again: it only fills
-- memberships that have no coupon yet, with coupons that have no membership.
UPDATE "coupon" AS c
SET "membership_id" = pick."membership_id"
FROM (
    SELECT DISTINCT ON (m."id") m."id" AS "membership_id", c2."id" AS "coupon_id"
    FROM "user_membership" AS m
    JOIN "coupon" AS c2
        ON c2."userId" = m."userId"
        AND c2."year" = m."year"
        AND c2."membership_id" IS NULL
    WHERE m."type" = 'CLUB'
        AND NOT EXISTS (
            SELECT 1 FROM "coupon" AS linked WHERE linked."membership_id" = m."id"
        )
    ORDER BY m."id", c2."created_at", c2."id"
) AS pick
WHERE c."id" = pick."coupon_id";
