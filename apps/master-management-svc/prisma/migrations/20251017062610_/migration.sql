/*
  Warnings:

  - You are about to drop the column `active` on the `motor_make` table. All the data in the column will be lost.
  - You are about to drop the column `deleted` on the `motor_make` table. All the data in the column will be lost.
  - You are about to drop the column `ipl_make_id` on the `motor_make` table. All the data in the column will be lost.
  - A unique constraint covering the columns `[name,is_deleted]` on the table `motor_make` will be added. If there are existing duplicate values, this will fail.

*/
-- DropIndex
DROP INDEX "public"."idx_make_is_active_deleted";

-- DropIndex
DROP INDEX "public"."motor_make_ipl_make_id_key";

-- AlterTable
ALTER TABLE "motor_make" DROP COLUMN "active",
DROP COLUMN "deleted",
DROP COLUMN "ipl_make_id",
ADD COLUMN     "deleted_at" TIMESTAMP(3),
ADD COLUMN     "deleted_by" TEXT,
ADD COLUMN     "is_active" BOOLEAN NOT NULL DEFAULT true,
ADD COLUMN     "is_deleted" BOOLEAN NOT NULL DEFAULT false;

-- CreateIndex
CREATE INDEX "motor_make_is_active_idx" ON "motor_make"("is_active");

-- CreateIndex
CREATE INDEX "motor_make_is_deleted_idx" ON "motor_make"("is_deleted");

-- CreateIndex
CREATE UNIQUE INDEX "motor_make_name_is_deleted_key" ON "motor_make"("name", "is_deleted");
