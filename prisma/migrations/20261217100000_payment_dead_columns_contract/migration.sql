-- #186, contract step. Drops the dead payment and membership columns, and turns
-- `payment.payment_method` into the `PaymentMethod` enum created by the expand
-- step.
--
-- Apply only after this version is deployed: the expand version still selects
-- these columns, and writes `payment.slug`.

-- Converted in place, keeping every value. A value outside the enum makes the
-- cast, and the whole migration, fail: nothing is changed.
ALTER TABLE "payment"
	ALTER COLUMN "payment_method" TYPE "PaymentMethod" USING "payment_method"::"PaymentMethod";

-- AlterTable
ALTER TABLE "payment" DROP COLUMN "product",
DROP COLUMN "slug";

-- AlterTable
ALTER TABLE "user_membership" DROP COLUMN "code",
DROP COLUMN "description",
DROP COLUMN "status";
