-- #188, contract step. Removes `MEMBER` from `UserRole` and drops the unused
-- `users.is_admin` (it equalled `role = ADMIN`).
--
-- Needs the expand migration (20261219100000_users_cleanup_expand) applied,
-- which moved every `MEMBER` row to `USER`: the cast below fails, changing
-- nothing, on any row still holding it. Apply after this version is deployed:
-- the expand version still selects `is_admin`.

-- AlterEnum
BEGIN;
CREATE TYPE "UserRole_new" AS ENUM ('ADMIN', 'USER');
ALTER TABLE "public"."users" ALTER COLUMN "role" DROP DEFAULT;
ALTER TABLE "users" ALTER COLUMN "role" TYPE "UserRole_new" USING ("role"::text::"UserRole_new");
ALTER TYPE "UserRole" RENAME TO "UserRole_old";
ALTER TYPE "UserRole_new" RENAME TO "UserRole";
DROP TYPE "public"."UserRole_old";
ALTER TABLE "users" ALTER COLUMN "role" SET DEFAULT 'USER';
COMMIT;

-- AlterTable
ALTER TABLE "users" DROP COLUMN "is_admin";

