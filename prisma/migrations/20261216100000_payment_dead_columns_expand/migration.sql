-- #186, expand step. Safe to apply before or after this version is deployed:
-- nothing here changes what the running version reads or writes.
--
-- `payment.slug` becomes nullable, so the contract version can stop writing it
-- before its migration drops the column. This version still writes it: the
-- previous one reads it as required. The contract step drops it, with
-- `payment.product` and `user_membership.code`, `description` and `status`.
--
-- The `PaymentMethod` type is created now and used by the contract step, which
-- converts `payment.payment_method` to it. Creating it ahead lets the contract
-- version, whose queries cast to this type, run before that conversion.

-- CreateEnum
CREATE TYPE "PaymentMethod" AS ENUM ('card', 'cash', 'bank_transfer');

-- AlterTable
ALTER TABLE "payment" ALTER COLUMN "slug" DROP NOT NULL;
