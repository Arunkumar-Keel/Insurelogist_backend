/*
  Warnings:

  - Added the required column `motor_category_id` to the `general_coverage` table without a default value. This is not possible if the table is not empty.
  - Added the required column `motor_category_id` to the `general_discount` table without a default value. This is not possible if the table is not empty.

*/
-- AlterTable
ALTER TABLE "general_coverage" ADD COLUMN     "motor_category_id" TEXT NOT NULL;

-- AlterTable
ALTER TABLE "general_discount" ADD COLUMN     "motor_category_id" TEXT NOT NULL;

-- CreateIndex
CREATE INDEX "general_coverage_motor_category_id_idx" ON "general_coverage"("motor_category_id");

-- CreateIndex
CREATE INDEX "general_discount_motor_category_id_idx" ON "general_discount"("motor_category_id");
