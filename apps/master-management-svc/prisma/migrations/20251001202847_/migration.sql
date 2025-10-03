/*
  Warnings:

  - You are about to drop the column `coverage_type` on the `general_coverage` table. All the data in the column will be lost.
  - Added the required column `coverage_type_id` to the `general_coverage` table without a default value. This is not possible if the table is not empty.
  - Added the required column `ipl_coverage_type_id` to the `general_coverage` table without a default value. This is not possible if the table is not empty.
  - Added the required column `ipl_policy_type_id` to the `general_product_addon_map` table without a default value. This is not possible if the table is not empty.
  - Added the required column `ipl_product_id` to the `general_product_addon_map` table without a default value. This is not possible if the table is not empty.
  - Added the required column `policy_type_id` to the `general_product_addon_map` table without a default value. This is not possible if the table is not empty.
  - Added the required column `ipl_policy_type_id` to the `general_product_coverage_map` table without a default value. This is not possible if the table is not empty.
  - Added the required column `ipl_product_id` to the `general_product_coverage_map` table without a default value. This is not possible if the table is not empty.
  - Added the required column `policy_type_id` to the `general_product_coverage_map` table without a default value. This is not possible if the table is not empty.
  - Added the required column `ipl_policy_type_id` to the `general_product_discount_map` table without a default value. This is not possible if the table is not empty.
  - Added the required column `ipl_product_id` to the `general_product_discount_map` table without a default value. This is not possible if the table is not empty.
  - Added the required column `policy_type_id` to the `general_product_discount_map` table without a default value. This is not possible if the table is not empty.

*/
-- AlterTable
ALTER TABLE "public"."general_coverage" DROP COLUMN "coverage_type",
ADD COLUMN     "coverage_type_id" TEXT NOT NULL,
ADD COLUMN     "ipl_coverage_type_id" TEXT NOT NULL;

-- AlterTable
ALTER TABLE "public"."general_product_addon_map" ADD COLUMN     "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
ADD COLUMN     "ipl_policy_type_id" TEXT NOT NULL,
ADD COLUMN     "ipl_product_id" TEXT NOT NULL,
ADD COLUMN     "policy_type_id" TEXT NOT NULL;

-- AlterTable
ALTER TABLE "public"."general_product_coverage_map" ADD COLUMN     "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
ADD COLUMN     "ipl_policy_type_id" TEXT NOT NULL,
ADD COLUMN     "ipl_product_id" TEXT NOT NULL,
ADD COLUMN     "policy_type_id" TEXT NOT NULL;

-- AlterTable
ALTER TABLE "public"."general_product_discount_map" ADD COLUMN     "ipl_policy_type_id" TEXT NOT NULL,
ADD COLUMN     "ipl_product_id" TEXT NOT NULL,
ADD COLUMN     "policy_type_id" TEXT NOT NULL;

-- DropEnum
DROP TYPE "public"."CoverageType";

-- CreateIndex
CREATE INDEX "general_addon_ipl_addon_id_idx" ON "public"."general_addon"("ipl_addon_id");

-- CreateIndex
CREATE INDEX "general_coverage_ipl_coverage_id_coverage_type_id_idx" ON "public"."general_coverage"("ipl_coverage_id", "coverage_type_id");

-- CreateIndex
CREATE INDEX "general_discount_ipl_discount_id_idx" ON "public"."general_discount"("ipl_discount_id");

-- AddForeignKey
ALTER TABLE "public"."general_coverage" ADD CONSTRAINT "general_coverage_coverage_type_id_fkey" FOREIGN KEY ("coverage_type_id") REFERENCES "public"."general_key_value_store"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."general_product_coverage_map" ADD CONSTRAINT "general_product_coverage_map_policy_type_id_fkey" FOREIGN KEY ("policy_type_id") REFERENCES "public"."general_key_value_store"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."general_product_addon_map" ADD CONSTRAINT "general_product_addon_map_policy_type_id_fkey" FOREIGN KEY ("policy_type_id") REFERENCES "public"."general_key_value_store"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."general_product_discount_map" ADD CONSTRAINT "general_product_discount_map_policy_type_id_fkey" FOREIGN KEY ("policy_type_id") REFERENCES "public"."general_key_value_store"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
