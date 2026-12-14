-- #189, contract step. The profile dates now live only in the date columns
-- added by 20261221100000_user_dates_expand (birth_date, vds_released_on,
-- medical_exam_valid_until), kept in step with these strings since then, and
-- caught up after that deploy.
--
-- Apply after this version is deployed: the expand version still selects and
-- writes the strings.

-- AlterTable
ALTER TABLE "users" DROP COLUMN "date_of_birth",
DROP COLUMN "medical_exam_valid_date",
DROP COLUMN "vds_release_date";
