/*
  Warnings:

  - The primary key for the `general_key_value_category` table will be changed. If it partially fails, the table could be left without primary key constraint.
  - You are about to drop the column `id_format` on the `general_key_value_category` table. All the data in the column will be lost.
  - The primary key for the `general_key_value_store` table will be changed. If it partially fails, the table could be left without primary key constraint.
  - You are about to drop the column `iplId` on the `general_key_value_store` table. All the data in the column will be lost.
  - You are about to drop the column `value_text` on the `general_key_value_store` table. All the data in the column will be lost.
  - The primary key for the `motor_body_style` table will be changed. If it partially fails, the table could be left without primary key constraint.
  - The primary key for the `motor_body_type` table will be changed. If it partially fails, the table could be left without primary key constraint.
  - The primary key for the `motor_key_value_category` table will be changed. If it partially fails, the table could be left without primary key constraint.
  - You are about to drop the column `id_format` on the `motor_key_value_category` table. All the data in the column will be lost.
  - The primary key for the `motor_key_value_store` table will be changed. If it partially fails, the table could be left without primary key constraint.
  - You are about to drop the column `iplId` on the `motor_key_value_store` table. All the data in the column will be lost.
  - You are about to drop the column `value_text` on the `motor_key_value_store` table. All the data in the column will be lost.
  - The primary key for the `motor_make` table will be changed. If it partially fails, the table could be left without primary key constraint.
  - You are about to drop the column `ipl_vehicle_category_id` on the `motor_make` table. All the data in the column will be lost.
  - The primary key for the `motor_model` table will be changed. If it partially fails, the table could be left without primary key constraint.
  - The primary key for the `motor_rto` table will be changed. If it partially fails, the table could be left without primary key constraint.
  - The primary key for the `motor_variant` table will be changed. If it partially fails, the table could be left without primary key constraint.
  - You are about to drop the `general_insurer_master` table. If the table is not empty, all the data it contains will be lost.
  - A unique constraint covering the columns `[ipl_body_style_id]` on the table `motor_body_style` will be added. If there are existing duplicate values, this will fail.
  - A unique constraint covering the columns `[name,motor_body_type_id]` on the table `motor_body_style` will be added. If there are existing duplicate values, this will fail.
  - A unique constraint covering the columns `[ipl_body_type_id]` on the table `motor_body_type` will be added. If there are existing duplicate values, this will fail.
  - A unique constraint covering the columns `[ipl_make_id]` on the table `motor_make` will be added. If there are existing duplicate values, this will fail.
  - A unique constraint covering the columns `[ipl_model_id]` on the table `motor_model` will be added. If there are existing duplicate values, this will fail.
  - A unique constraint covering the columns `[name,motor_make_id]` on the table `motor_model` will be added. If there are existing duplicate values, this will fail.
  - A unique constraint covering the columns `[ipl_variant_id]` on the table `motor_variant` will be added. If there are existing duplicate values, this will fail.
  - A unique constraint covering the columns `[name,motor_model_id]` on the table `motor_variant` will be added. If there are existing duplicate values, this will fail.
  - Added the required column `ipl_id_format` to the `general_key_value_category` table without a default value. This is not possible if the table is not empty.
  - The required column `id` was added to the `general_key_value_store` table with a prisma-level default value. This is not possible if the table is not empty. Please add this column as optional, then populate it before making it required.
  - Added the required column `ipl_id` to the `general_key_value_store` table without a default value. This is not possible if the table is not empty.
  - The required column `id` was added to the `motor_body_style` table with a prisma-level default value. This is not possible if the table is not empty. Please add this column as optional, then populate it before making it required.
  - Added the required column `motor_body_type_id` to the `motor_body_style` table without a default value. This is not possible if the table is not empty.
  - The required column `id` was added to the `motor_body_type` table with a prisma-level default value. This is not possible if the table is not empty. Please add this column as optional, then populate it before making it required.
  - Added the required column `ipl_id_format` to the `motor_key_value_category` table without a default value. This is not possible if the table is not empty.
  - The required column `id` was added to the `motor_key_value_store` table with a prisma-level default value. This is not possible if the table is not empty. Please add this column as optional, then populate it before making it required.
  - Added the required column `ipl_id` to the `motor_key_value_store` table without a default value. This is not possible if the table is not empty.
  - The required column `id` was added to the `motor_make` table with a prisma-level default value. This is not possible if the table is not empty. Please add this column as optional, then populate it before making it required.
  - The required column `id` was added to the `motor_model` table with a prisma-level default value. This is not possible if the table is not empty. Please add this column as optional, then populate it before making it required.
  - Added the required column `motor_make_id` to the `motor_model` table without a default value. This is not possible if the table is not empty.
  - The required column `id` was added to the `motor_rto` table with a prisma-level default value. This is not possible if the table is not empty. Please add this column as optional, then populate it before making it required.
  - Added the required column `ipl_city_id` to the `motor_rto` table without a default value. This is not possible if the table is not empty.
  - The required column `id` was added to the `motor_variant` table with a prisma-level default value. This is not possible if the table is not empty. Please add this column as optional, then populate it before making it required.
  - Added the required column `motor_model_id` to the `motor_variant` table without a default value. This is not possible if the table is not empty.

*/
-- DropForeignKey
ALTER TABLE "public"."general_key_value_store" DROP CONSTRAINT "general_key_value_store_category_id_fkey";

-- DropForeignKey
ALTER TABLE "public"."general_key_value_store" DROP CONSTRAINT "general_key_value_store_parent_key_id_fkey";

-- DropForeignKey
ALTER TABLE "public"."motor_body_style" DROP CONSTRAINT "motor_body_style_ipl_body_type_id_fkey";

-- DropForeignKey
ALTER TABLE "public"."motor_key_value_store" DROP CONSTRAINT "motor_key_value_store_category_id_fkey";

-- DropForeignKey
ALTER TABLE "public"."motor_key_value_store" DROP CONSTRAINT "motor_key_value_store_parent_key_id_fkey";

-- DropForeignKey
ALTER TABLE "public"."motor_model" DROP CONSTRAINT "motor_model_ipl_make_id_fkey";

-- DropForeignKey
ALTER TABLE "public"."motor_variant" DROP CONSTRAINT "motor_variant_ipl_model_id_fkey";

-- DropIndex
DROP INDEX "public"."motor_model_name_ipl_make_id_key";

-- DropIndex
DROP INDEX "public"."motor_variant_name_ipl_model_id_key";

-- AlterTable
ALTER TABLE "public"."general_key_value_category" DROP CONSTRAINT "general_key_value_category_pkey",
DROP COLUMN "id_format",
ADD COLUMN     "ipl_id_format" TEXT NOT NULL,
ALTER COLUMN "id" DROP DEFAULT,
ALTER COLUMN "id" SET DATA TYPE TEXT,
ADD CONSTRAINT "general_key_value_category_pkey" PRIMARY KEY ("id");
DROP SEQUENCE "general_key_value_category_id_seq";

-- AlterTable
ALTER TABLE "public"."general_key_value_store" DROP CONSTRAINT "general_key_value_store_pkey",
DROP COLUMN "iplId",
DROP COLUMN "value_text",
ADD COLUMN     "id" TEXT NOT NULL,
ADD COLUMN     "ipl_id" TEXT NOT NULL,
ALTER COLUMN "category_id" SET DATA TYPE TEXT,
ALTER COLUMN "parent_key_id" SET DATA TYPE TEXT,
ADD CONSTRAINT "general_key_value_store_pkey" PRIMARY KEY ("id");

-- AlterTable
ALTER TABLE "public"."motor_body_style" DROP CONSTRAINT "motor_body_style_pkey",
ADD COLUMN     "id" TEXT NOT NULL,
ADD COLUMN     "motor_body_type_id" TEXT NOT NULL,
ADD CONSTRAINT "motor_body_style_pkey" PRIMARY KEY ("id");

-- AlterTable
ALTER TABLE "public"."motor_body_type" DROP CONSTRAINT "motor_body_type_pkey",
ADD COLUMN     "id" TEXT NOT NULL,
ADD CONSTRAINT "motor_body_type_pkey" PRIMARY KEY ("id");

-- AlterTable
ALTER TABLE "public"."motor_key_value_category" DROP CONSTRAINT "motor_key_value_category_pkey",
DROP COLUMN "id_format",
ADD COLUMN     "ipl_id_format" TEXT NOT NULL,
ALTER COLUMN "id" DROP DEFAULT,
ALTER COLUMN "id" SET DATA TYPE TEXT,
ADD CONSTRAINT "motor_key_value_category_pkey" PRIMARY KEY ("id");
DROP SEQUENCE "motor_key_value_category_id_seq";

-- AlterTable
ALTER TABLE "public"."motor_key_value_store" DROP CONSTRAINT "motor_key_value_store_pkey",
DROP COLUMN "iplId",
DROP COLUMN "value_text",
ADD COLUMN     "id" TEXT NOT NULL,
ADD COLUMN     "ipl_id" TEXT NOT NULL,
ALTER COLUMN "category_id" SET DATA TYPE TEXT,
ALTER COLUMN "parent_key_id" SET DATA TYPE TEXT,
ADD CONSTRAINT "motor_key_value_store_pkey" PRIMARY KEY ("id");

-- AlterTable
ALTER TABLE "public"."motor_make" DROP CONSTRAINT "motor_make_pkey",
DROP COLUMN "ipl_vehicle_category_id",
ADD COLUMN     "id" TEXT NOT NULL,
ADD CONSTRAINT "motor_make_pkey" PRIMARY KEY ("id");

-- AlterTable
ALTER TABLE "public"."motor_model" DROP CONSTRAINT "motor_model_pkey",
ADD COLUMN     "id" TEXT NOT NULL,
ADD COLUMN     "motor_make_id" TEXT NOT NULL,
ADD CONSTRAINT "motor_model_pkey" PRIMARY KEY ("id");

-- AlterTable
ALTER TABLE "public"."motor_rto" DROP CONSTRAINT "motor_rto_pkey",
ADD COLUMN     "id" TEXT NOT NULL,
ADD COLUMN     "ipl_city_id" TEXT NOT NULL,
ADD CONSTRAINT "motor_rto_pkey" PRIMARY KEY ("id");

-- AlterTable
ALTER TABLE "public"."motor_variant" DROP CONSTRAINT "motor_variant_pkey",
ADD COLUMN     "id" TEXT NOT NULL,
ADD COLUMN     "motor_model_id" TEXT NOT NULL,
ADD CONSTRAINT "motor_variant_pkey" PRIMARY KEY ("id");

-- DropTable
DROP TABLE "public"."general_insurer_master";

-- CreateTable
CREATE TABLE "public"."general_insurer" (
    "id" TEXT NOT NULL,
    "ipl_insurer_id" VARCHAR(50) NOT NULL,
    "company_name" VARCHAR(255) NOT NULL,
    "company_code" VARCHAR(50),
    "company_type" VARCHAR(50) NOT NULL,
    "ipl_integrated" BOOLEAN NOT NULL DEFAULT false,
    "website_url" TEXT NOT NULL,
    "sort_order" INTEGER NOT NULL DEFAULT 0,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "deleted" BOOLEAN NOT NULL DEFAULT false,
    "created_by" TEXT,
    "updated_by" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "general_insurer_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "general_insurer_ipl_insurer_id_key" ON "public"."general_insurer"("ipl_insurer_id");

-- CreateIndex
CREATE INDEX "idx_company_name" ON "public"."general_insurer"("company_name");

-- CreateIndex
CREATE INDEX "idx_company_code" ON "public"."general_insurer"("company_code");

-- CreateIndex
CREATE INDEX "idx_company_type" ON "public"."general_insurer"("company_type");

-- CreateIndex
CREATE INDEX "idx_insurer_is_active_deleted" ON "public"."general_insurer"("active", "deleted");

-- CreateIndex
CREATE UNIQUE INDEX "motor_body_style_ipl_body_style_id_key" ON "public"."motor_body_style"("ipl_body_style_id");

-- CreateIndex
CREATE UNIQUE INDEX "motor_body_style_name_motor_body_type_id_key" ON "public"."motor_body_style"("name", "motor_body_type_id");

-- CreateIndex
CREATE UNIQUE INDEX "motor_body_type_ipl_body_type_id_key" ON "public"."motor_body_type"("ipl_body_type_id");

-- CreateIndex
CREATE UNIQUE INDEX "motor_make_ipl_make_id_key" ON "public"."motor_make"("ipl_make_id");

-- CreateIndex
CREATE UNIQUE INDEX "motor_model_ipl_model_id_key" ON "public"."motor_model"("ipl_model_id");

-- CreateIndex
CREATE UNIQUE INDEX "motor_model_name_motor_make_id_key" ON "public"."motor_model"("name", "motor_make_id");

-- CreateIndex
CREATE UNIQUE INDEX "motor_variant_ipl_variant_id_key" ON "public"."motor_variant"("ipl_variant_id");

-- CreateIndex
CREATE UNIQUE INDEX "motor_variant_name_motor_model_id_key" ON "public"."motor_variant"("name", "motor_model_id");

-- AddForeignKey
ALTER TABLE "public"."motor_model" ADD CONSTRAINT "motor_model_motor_make_id_fkey" FOREIGN KEY ("motor_make_id") REFERENCES "public"."motor_make"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."motor_variant" ADD CONSTRAINT "motor_variant_motor_model_id_fkey" FOREIGN KEY ("motor_model_id") REFERENCES "public"."motor_model"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."motor_body_style" ADD CONSTRAINT "motor_body_style_motor_body_type_id_fkey" FOREIGN KEY ("motor_body_type_id") REFERENCES "public"."motor_body_type"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."motor_key_value_store" ADD CONSTRAINT "motor_key_value_store_category_id_fkey" FOREIGN KEY ("category_id") REFERENCES "public"."motor_key_value_category"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."motor_key_value_store" ADD CONSTRAINT "motor_key_value_store_parent_key_id_fkey" FOREIGN KEY ("parent_key_id") REFERENCES "public"."motor_key_value_store"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."general_key_value_store" ADD CONSTRAINT "general_key_value_store_category_id_fkey" FOREIGN KEY ("category_id") REFERENCES "public"."general_key_value_category"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."general_key_value_store" ADD CONSTRAINT "general_key_value_store_parent_key_id_fkey" FOREIGN KEY ("parent_key_id") REFERENCES "public"."general_key_value_store"("id") ON DELETE SET NULL ON UPDATE CASCADE;
