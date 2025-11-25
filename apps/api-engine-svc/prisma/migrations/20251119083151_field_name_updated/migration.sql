/*
  Warnings:

  - You are about to drop the column `performance_metricts` on the `schema_validations` table. All the data in the column will be lost.

*/
-- AlterTable
ALTER TABLE "schema_validations" DROP COLUMN "performance_metricts",
ADD COLUMN     "performance_metrics" JSONB;

-- AlterTable
ALTER TABLE "schema_versions" ALTER COLUMN "is_production_ready" DROP NOT NULL;
