/*
  Warnings:

  - A unique constraint covering the columns `[ipl_bank_id]` on the table `general_bank` will be added. If there are existing duplicate values, this will fail.
  - Added the required column `ipl_bank_id` to the `general_bank_branch` table without a default value. This is not possible if the table is not empty.
  - Added the required column `ipl_district_id` to the `general_city` table without a default value. This is not possible if the table is not empty.
  - Added the required column `ipl_state_id` to the `general_district` table without a default value. This is not possible if the table is not empty.
  - Added the required column `ipl_city_id` to the `general_pincode` table without a default value. This is not possible if the table is not empty.
  - Added the required column `ipl_country_id` to the `general_pincode` table without a default value. This is not possible if the table is not empty.
  - Added the required column `ipl_district_id` to the `general_pincode` table without a default value. This is not possible if the table is not empty.
  - Added the required column `ipl_state_id` to the `general_pincode` table without a default value. This is not possible if the table is not empty.
  - Added the required column `ipl_state_id` to the `general_state` table without a default value. This is not possible if the table is not empty.
  - Added the required column `ipl_rto_region_id` to the `motor_rto` table without a default value. This is not possible if the table is not empty.
  - Added the required column `ipl_rto_zone_id` to the `motor_rto` table without a default value. This is not possible if the table is not empty.
  - Added the required column `name` to the `motor_rto` table without a default value. This is not possible if the table is not empty.
  - Added the required column `rto_code` to the `motor_rto` table without a default value. This is not possible if the table is not empty.
  - Added the required column `rto_region` to the `motor_rto` table without a default value. This is not possible if the table is not empty.
  - Added the required column `rto_zone` to the `motor_rto` table without a default value. This is not possible if the table is not empty.
  - Added the required column `body_style_id` to the `motor_variant` table without a default value. This is not possible if the table is not empty.
  - Added the required column `body_type_id` to the `motor_variant` table without a default value. This is not possible if the table is not empty.
  - Added the required column `carrying_capacity` to the `motor_variant` table without a default value. This is not possible if the table is not empty.
  - Added the required column `engine_capacity` to the `motor_variant` table without a default value. This is not possible if the table is not empty.
  - Added the required column `fuel_type_id` to the `motor_variant` table without a default value. This is not possible if the table is not empty.
  - Added the required column `iib_code` to the `motor_variant` table without a default value. This is not possible if the table is not empty.
  - Added the required column `seat_capacity` to the `motor_variant` table without a default value. This is not possible if the table is not empty.
  - Added the required column `wheels` to the `motor_variant` table without a default value. This is not possible if the table is not empty.

*/
-- CreateEnum
CREATE TYPE "public"."CoverageType" AS ENUM ('OPTIONAL', 'ADDITIONAL');

-- DropIndex
DROP INDEX "public"."idx_insurer_is_active_deleted";

-- AlterTable
ALTER TABLE "public"."general_bank_branch" ADD COLUMN     "ipl_bank_id" TEXT NOT NULL;

-- AlterTable
ALTER TABLE "public"."general_city" ADD COLUMN     "ipl_district_id" TEXT NOT NULL;

-- AlterTable
ALTER TABLE "public"."general_district" ADD COLUMN     "ipl_state_id" TEXT NOT NULL;

-- AlterTable
ALTER TABLE "public"."general_key_value_category" ALTER COLUMN "ipl_id_format" DROP NOT NULL;

-- AlterTable
ALTER TABLE "public"."general_pincode" ADD COLUMN     "ipl_city_id" TEXT NOT NULL,
ADD COLUMN     "ipl_country_id" TEXT NOT NULL,
ADD COLUMN     "ipl_district_id" TEXT NOT NULL,
ADD COLUMN     "ipl_state_id" TEXT NOT NULL;

-- AlterTable
ALTER TABLE "public"."general_state" ADD COLUMN     "ipl_state_id" TEXT NOT NULL;

-- AlterTable
ALTER TABLE "public"."motor_key_value_category" ALTER COLUMN "ipl_id_format" DROP NOT NULL;

-- AlterTable
ALTER TABLE "public"."motor_rto" ADD COLUMN     "ipl_rto_region_id" TEXT NOT NULL,
ADD COLUMN     "ipl_rto_zone_id" TEXT NOT NULL,
ADD COLUMN     "name" TEXT NOT NULL,
ADD COLUMN     "rto_code" TEXT NOT NULL,
ADD COLUMN     "rto_region" TEXT NOT NULL,
ADD COLUMN     "rto_zone" TEXT NOT NULL;

-- AlterTable
ALTER TABLE "public"."motor_variant" ADD COLUMN     "body_style_id" TEXT NOT NULL,
ADD COLUMN     "body_type_id" TEXT NOT NULL,
ADD COLUMN     "carrying_capacity" INTEGER NOT NULL,
ADD COLUMN     "engine_capacity" INTEGER NOT NULL,
ADD COLUMN     "fuel_type_id" TEXT NOT NULL,
ADD COLUMN     "iib_code" INTEGER NOT NULL,
ADD COLUMN     "seat_capacity" INTEGER NOT NULL,
ADD COLUMN     "wheels" INTEGER NOT NULL;

-- CreateTable
CREATE TABLE "public"."general_financer_list" (
    "id" TEXT NOT NULL,
    "ipl_financer_id" VARCHAR(50) NOT NULL,
    "name" VARCHAR(255) NOT NULL,
    "sort_order" INTEGER NOT NULL DEFAULT 0,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "deleted" BOOLEAN NOT NULL DEFAULT false,
    "created_by" TEXT,
    "updated_by" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "general_financer_list_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."general_contact" (
    "id" TEXT NOT NULL,
    "entity_type_id" TEXT NOT NULL,
    "entity_id" TEXT NOT NULL,
    "contact_type_id" TEXT NOT NULL,
    "value" TEXT NOT NULL,
    "primary" BOOLEAN NOT NULL DEFAULT false,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "deleted" BOOLEAN NOT NULL DEFAULT false,
    "created_by" TEXT,
    "updated_by" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "general_contact_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."general_addon" (
    "id" TEXT NOT NULL,
    "ipl_addon_id" VARCHAR(50) NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "auto_apply" BOOLEAN NOT NULL DEFAULT false,
    "mandatory" BOOLEAN NOT NULL DEFAULT false,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "deleted" BOOLEAN NOT NULL DEFAULT false,
    "created_by" TEXT,
    "updated_by" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "general_addon_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."general_coverage" (
    "id" TEXT NOT NULL,
    "ipl_coverage_id" VARCHAR(50) NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "coverage_type" "public"."CoverageType" NOT NULL,
    "auto_apply" BOOLEAN NOT NULL DEFAULT false,
    "mandatory" BOOLEAN NOT NULL DEFAULT false,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "deleted" BOOLEAN NOT NULL DEFAULT false,
    "created_by" TEXT,
    "updated_by" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "general_coverage_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."general_discount" (
    "id" TEXT NOT NULL,
    "ipl_discount_id" VARCHAR(50) NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "maxLimit" DECIMAL(10,2),
    "auto_apply" BOOLEAN NOT NULL DEFAULT false,
    "mandatory" BOOLEAN NOT NULL DEFAULT false,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "deleted" BOOLEAN NOT NULL DEFAULT false,
    "created_by" TEXT,
    "updated_by" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "general_discount_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."general_product_coverage_map" (
    "id" TEXT NOT NULL,
    "product_id" TEXT NOT NULL,
    "coverage_id" TEXT NOT NULL,

    CONSTRAINT "general_product_coverage_map_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."general_product_addon_map" (
    "id" TEXT NOT NULL,
    "product_id" TEXT NOT NULL,
    "addon_id" TEXT NOT NULL,

    CONSTRAINT "general_product_addon_map_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."general_product_discount_map" (
    "id" TEXT NOT NULL,
    "product_id" TEXT NOT NULL,
    "discount_id" TEXT NOT NULL,

    CONSTRAINT "general_product_discount_map_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "general_financer_list_ipl_financer_id_key" ON "public"."general_financer_list"("ipl_financer_id");

-- CreateIndex
CREATE INDEX "idx_financer_list_is_active_deleted" ON "public"."general_financer_list"("active", "deleted", "sort_order");

-- CreateIndex
CREATE INDEX "idx_contact_lookup" ON "public"."general_contact"("entity_type_id", "entity_id", "contact_type_id", "active", "deleted");

-- CreateIndex
CREATE UNIQUE INDEX "general_addon_ipl_addon_id_key" ON "public"."general_addon"("ipl_addon_id");

-- CreateIndex
CREATE UNIQUE INDEX "general_coverage_ipl_coverage_id_key" ON "public"."general_coverage"("ipl_coverage_id");

-- CreateIndex
CREATE UNIQUE INDEX "general_discount_ipl_discount_id_key" ON "public"."general_discount"("ipl_discount_id");

-- CreateIndex
CREATE UNIQUE INDEX "general_product_coverage_map_product_id_coverage_id_key" ON "public"."general_product_coverage_map"("product_id", "coverage_id");

-- CreateIndex
CREATE UNIQUE INDEX "general_product_addon_map_product_id_addon_id_key" ON "public"."general_product_addon_map"("product_id", "addon_id");

-- CreateIndex
CREATE UNIQUE INDEX "general_product_discount_map_product_id_discount_id_key" ON "public"."general_product_discount_map"("product_id", "discount_id");

-- CreateIndex
CREATE UNIQUE INDEX "general_bank_ipl_bank_id_key" ON "public"."general_bank"("ipl_bank_id");

-- CreateIndex
CREATE INDEX "idx_insurer_is_active_deleted" ON "public"."general_insurer"("active", "deleted", "sort_order");

-- AddForeignKey
ALTER TABLE "public"."general_contact" ADD CONSTRAINT "general_contact_entity_type_id_fkey" FOREIGN KEY ("entity_type_id") REFERENCES "public"."general_entity_type"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."general_contact" ADD CONSTRAINT "general_contact_contact_type_id_fkey" FOREIGN KEY ("contact_type_id") REFERENCES "public"."general_key_value_store"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."general_product_coverage_map" ADD CONSTRAINT "general_product_coverage_map_product_id_fkey" FOREIGN KEY ("product_id") REFERENCES "public"."general_key_value_store"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."general_product_coverage_map" ADD CONSTRAINT "general_product_coverage_map_coverage_id_fkey" FOREIGN KEY ("coverage_id") REFERENCES "public"."general_coverage"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."general_product_addon_map" ADD CONSTRAINT "general_product_addon_map_product_id_fkey" FOREIGN KEY ("product_id") REFERENCES "public"."general_key_value_store"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."general_product_addon_map" ADD CONSTRAINT "general_product_addon_map_addon_id_fkey" FOREIGN KEY ("addon_id") REFERENCES "public"."general_addon"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."general_product_discount_map" ADD CONSTRAINT "general_product_discount_map_product_id_fkey" FOREIGN KEY ("product_id") REFERENCES "public"."general_key_value_store"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."general_product_discount_map" ADD CONSTRAINT "general_product_discount_map_discount_id_fkey" FOREIGN KEY ("discount_id") REFERENCES "public"."general_discount"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."motor_rto" ADD CONSTRAINT "motor_rto_rto_region_fkey" FOREIGN KEY ("rto_region") REFERENCES "public"."motor_key_value_store"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."motor_rto" ADD CONSTRAINT "motor_rto_rto_zone_fkey" FOREIGN KEY ("rto_zone") REFERENCES "public"."motor_key_value_store"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
