/*
  Warnings:

  - You are about to drop the column `make_code` on the `rc_vehicle` table. All the data in the column will be lost.
  - You are about to drop the column `model_code` on the `rc_vehicle` table. All the data in the column will be lost.
  - You are about to drop the column `variant_code` on the `rc_vehicle` table. All the data in the column will be lost.

*/
-- DropIndex
DROP INDEX "public"."rc_vehicle_make_code_model_code_variant_code_idx";

-- AlterTable
ALTER TABLE "public"."rc_vehicle" DROP COLUMN "make_code",
DROP COLUMN "model_code",
DROP COLUMN "variant_code",
ADD COLUMN     "g_financer_name" TEXT,
ADD COLUMN     "g_insurance_com_name" TEXT,
ADD COLUMN     "m_make_name" TEXT,
ADD COLUMN     "m_model_name" TEXT,
ADD COLUMN     "m_variant_name" TEXT;

-- CreateIndex
CREATE INDEX "rc_vehicle_m_make_name_m_model_name_m_variant_name_idx" ON "public"."rc_vehicle"("m_make_name", "m_model_name", "m_variant_name");
