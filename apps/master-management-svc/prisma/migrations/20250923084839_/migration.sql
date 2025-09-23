/*
  Warnings:

  - A unique constraint covering the columns `[ipl_bank_id]` on the table `general_bank` will be added. If there are existing duplicate values, this will fail.

*/
-- CreateEnum
CREATE TYPE "public"."CoverageType" AS ENUM ('OPTIONAL', 'ADDITIONAL');

-- DropIndex
DROP INDEX "public"."idx_insurer_is_active_deleted";

-- AlterTable
ALTER TABLE "public"."general_key_value_category" ALTER COLUMN "ipl_id_format" DROP NOT NULL;

-- AlterTable
ALTER TABLE "public"."motor_key_value_category" ALTER COLUMN "ipl_id_format" DROP NOT NULL;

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
