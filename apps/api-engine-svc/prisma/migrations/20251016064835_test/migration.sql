/*
  Warnings:

  - You are about to drop the column `environment_id` on the `insurer_registry` table. All the data in the column will be lost.
  - You are about to drop the column `insurer_id` on the `insurer_registry` table. All the data in the column will be lost.
  - A unique constraint covering the columns `[g_insurer_id,environment]` on the table `insurer_registry` will be added. If there are existing duplicate values, this will fail.
  - Added the required column `environment` to the `insurer_registry` table without a default value. This is not possible if the table is not empty.
  - Added the required column `g_insurer_id` to the `insurer_registry` table without a default value. This is not possible if the table is not empty.

*/
-- CreateEnum
CREATE TYPE "public"."Environment" AS ENUM ('dev', 'prod', 'uat');

-- DropForeignKey
ALTER TABLE "public"."insurer_registry" DROP CONSTRAINT "insurer_registry_environment_id_fkey";

-- DropIndex
DROP INDEX "public"."idx_insurer_registry_environment";

-- DropIndex
DROP INDEX "public"."idx_insurer_registry_insurer";

-- DropIndex
DROP INDEX "public"."insurer_registry_insurer_id_environment_id_key";

-- AlterTable
ALTER TABLE "public"."insurer_registry" DROP COLUMN "environment_id",
DROP COLUMN "insurer_id",
ADD COLUMN     "environment" "public"."Environment" NOT NULL,
ADD COLUMN     "g_insurer_id" TEXT NOT NULL;

-- CreateIndex
CREATE INDEX "insurer_registry_g_insurer_id_idx" ON "public"."insurer_registry"("g_insurer_id");

-- CreateIndex
CREATE INDEX "insurer_registry_environment_idx" ON "public"."insurer_registry"("environment");

-- CreateIndex
CREATE UNIQUE INDEX "insurer_registry_g_insurer_id_environment_key" ON "public"."insurer_registry"("g_insurer_id", "environment");

-- RenameIndex
ALTER INDEX "public"."idx_ins_reg_is_active_deleted" RENAME TO "insurer_registry_active_deleted_idx";
