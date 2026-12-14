-- #187. Deleting a user no longer erases their payments and memberships
-- (was CASCADE), nor frees their coupon (was SET NULL: `claimCoupon` would
-- then hand the used code to the next member). The delete is refused instead.
-- Users are soft-deleted (`deletedAt`) and no code hard-deletes them, so
-- nothing changes for the app: safe to apply before or after the deploy.

-- DropForeignKey
ALTER TABLE "coupon" DROP CONSTRAINT "coupon_userId_fkey";

-- DropForeignKey
ALTER TABLE "payment" DROP CONSTRAINT "payment_userId_fkey";

-- DropForeignKey
ALTER TABLE "user_membership" DROP CONSTRAINT "user_membership_userId_fkey";

-- AddForeignKey
ALTER TABLE "user_membership" ADD CONSTRAINT "user_membership_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "payment" ADD CONSTRAINT "payment_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "coupon" ADD CONSTRAINT "coupon_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

