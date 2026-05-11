-- AlterTable
ALTER TABLE "general_addon" ADD COLUMN     "is_previous_policy" BOOLEAN;

-- AlterTable
ALTER TABLE "general_coverage" ALTER COLUMN "is_previous_policy" DROP NOT NULL;

-- AlterTable
ALTER TABLE "general_discount" ADD COLUMN     "is_previous_policy" BOOLEAN;

-- CreateIndex
CREATE INDEX "general_addon_is_previous_policy_idx" ON "general_addon"("is_previous_policy");

-- CreateIndex
CREATE INDEX "general_discount_is_previous_policy_idx" ON "general_discount"("is_previous_policy");
DROP INDEX IF EXISTS general_coverage_name_type_unique;


CREATE UNIQUE INDEX general_coverage_name_type_motorcategory_unique
ON general_coverage ("name", "motor_category_id", "coverage_type_id")
WHERE is_deleted = false;

DROP INDEX IF EXISTS general_discount_name_unique;


CREATE UNIQUE INDEX general_discount_name_type_motorcategory_unique
ON general_discount ("name", "motor_category_id")
WHERE is_deleted = false;