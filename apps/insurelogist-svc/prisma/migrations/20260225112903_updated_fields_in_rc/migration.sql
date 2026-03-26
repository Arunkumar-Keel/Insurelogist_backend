/*
  Warnings:

  - The values [AZLOGICS] on the enum `RcDataSource` will be removed. If these variants are still used in the database, this will fail.
  - You are about to drop the column `g_financer_name` on the `rc_vehicle` table. All the data in the column will be lost.
  - You are about to drop the column `g_insurance_com_name` on the `rc_vehicle` table. All the data in the column will be lost.
  - You are about to drop the column `m_make_name` on the `rc_vehicle` table. All the data in the column will be lost.
  - You are about to drop the column `m_model_name` on the `rc_vehicle` table. All the data in the column will be lost.
  - You are about to drop the column `m_variant_name` on the `rc_vehicle` table. All the data in the column will be lost.
  - You are about to drop the column `rto_code_external` on the `rc_vehicle` table. All the data in the column will be lost.

*/
-- AlterEnum
BEGIN;
CREATE TYPE "public"."RcDataSource_new" AS ENUM ('SUREPASS');
ALTER TABLE "public"."rc_raw" ALTER COLUMN "source" DROP DEFAULT;
ALTER TABLE "public"."rc_raw" ALTER COLUMN "source" TYPE "public"."RcDataSource_new" USING ("source"::text::"public"."RcDataSource_new");
ALTER TYPE "public"."RcDataSource" RENAME TO "RcDataSource_old";
ALTER TYPE "public"."RcDataSource_new" RENAME TO "RcDataSource";
DROP TYPE "public"."RcDataSource_old";
ALTER TABLE "public"."rc_raw" ALTER COLUMN "source" SET DEFAULT 'SUREPASS';
COMMIT;

-- DropIndex
DROP INDEX "public"."rc_vehicle_m_make_name_m_model_name_m_variant_name_idx";

-- DropIndex
DROP INDEX "public"."rc_vehicle_rto_code_external_state_code_idx";

-- AlterTable
ALTER TABLE "public"."rc_raw" ALTER COLUMN "source" SET DEFAULT 'SUREPASS';

-- AlterTable
ALTER TABLE "public"."rc_vehicle" DROP COLUMN "g_financer_name",
DROP COLUMN "g_insurance_com_name",
DROP COLUMN "m_make_name",
DROP COLUMN "m_model_name",
DROP COLUMN "m_variant_name",
DROP COLUMN "rto_code_external",
ADD COLUMN     "g_financer_id" TEXT,
ADD COLUMN     "g_prev_insurance_id" TEXT,
ADD COLUMN     "m_make_id" TEXT,
ADD COLUMN     "m_model_id" TEXT,
ADD COLUMN     "m_rto_id" TEXT,
ADD COLUMN     "m_variant_id" TEXT,
ADD COLUMN     "rto_code" TEXT;

-- CreateIndex
CREATE INDEX "rc_vehicle_m_rto_id_idx" ON "public"."rc_vehicle"("m_rto_id");

-- CreateIndex
CREATE INDEX "rc_vehicle_g_prev_insurance_id_idx" ON "public"."rc_vehicle"("g_prev_insurance_id");

-- CreateIndex
CREATE INDEX "rc_vehicle_g_financer_id_idx" ON "public"."rc_vehicle"("g_financer_id");

-- CreateIndex
CREATE INDEX "rc_vehicle_m_make_id_idx" ON "public"."rc_vehicle"("m_make_id");

-- CreateIndex
CREATE INDEX "rc_vehicle_m_model_id_idx" ON "public"."rc_vehicle"("m_model_id");

-- CreateIndex
CREATE INDEX "rc_vehicle_m_variant_id_idx" ON "public"."rc_vehicle"("m_variant_id");

-- CreateIndex
CREATE INDEX "rc_vehicle_rto_code_state_code_idx" ON "public"."rc_vehicle"("rto_code", "state_code");
