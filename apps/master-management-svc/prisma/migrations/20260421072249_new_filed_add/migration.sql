/*
  Warnings:

  - Added the required column `motor_category_id` to the `general_addon` table without a default value. This is not possible if the table is not empty.

*/
-- AlterTable
ALTER TABLE "general_addon" ADD COLUMN     "motor_category_id" TEXT NOT NULL;

-- CreateIndex
CREATE INDEX "general_addon_motor_category_id_idx" ON "general_addon"("motor_category_id");
DROP INDEX IF EXISTS general_addon_name_unique;

CREATE UNIQUE INDEX general_addon_name_motor_category_unique
ON general_addon ("name", "motor_category_id")
WHERE is_deleted = false;