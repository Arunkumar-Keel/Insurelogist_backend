/*
  Warnings:

  - You are about to drop the `key_value_category` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `key_value_entity` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `key_value_store` table. If the table is not empty, all the data it contains will be lost.
  - Added the required column `created_by` to the `motor_make` table without a default value. This is not possible if the table is not empty.
  - Added the required column `updated_by` to the `motor_make` table without a default value. This is not possible if the table is not empty.
  - Added the required column `created_by` to the `motor_model` table without a default value. This is not possible if the table is not empty.
  - Added the required column `updated_by` to the `motor_model` table without a default value. This is not possible if the table is not empty.
  - Added the required column `created_by` to the `motor_rto` table without a default value. This is not possible if the table is not empty.
  - Added the required column `updated_by` to the `motor_rto` table without a default value. This is not possible if the table is not empty.
  - Added the required column `created_by` to the `motor_variant` table without a default value. This is not possible if the table is not empty.
  - Added the required column `updated_by` to the `motor_variant` table without a default value. This is not possible if the table is not empty.

*/
-- DropForeignKey
ALTER TABLE "public"."key_value_store" DROP CONSTRAINT "key_value_store_category_id_fkey";

-- DropForeignKey
ALTER TABLE "public"."key_value_store" DROP CONSTRAINT "key_value_store_entity_id_fkey";

-- AlterTable
ALTER TABLE "public"."motor_make" ADD COLUMN     "created_by" TEXT NOT NULL,
ADD COLUMN     "deleted" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "updated_by" TEXT NOT NULL;

-- AlterTable
ALTER TABLE "public"."motor_model" ADD COLUMN     "created_by" TEXT NOT NULL,
ADD COLUMN     "deleted" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "updated_by" TEXT NOT NULL;

-- AlterTable
ALTER TABLE "public"."motor_rto" ADD COLUMN     "created_by" TEXT NOT NULL,
ADD COLUMN     "deleted" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "updated_by" TEXT NOT NULL;

-- AlterTable
ALTER TABLE "public"."motor_variant" ADD COLUMN     "created_by" TEXT NOT NULL,
ADD COLUMN     "deleted" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "updated_by" TEXT NOT NULL;

-- DropTable
DROP TABLE "public"."key_value_category";

-- DropTable
DROP TABLE "public"."key_value_entity";

-- DropTable
DROP TABLE "public"."key_value_store";

-- CreateTable
CREATE TABLE "public"."motor_body_type" (
    "ipl_body_type_id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "deleted" BOOLEAN NOT NULL DEFAULT false,
    "created_by" TEXT NOT NULL,
    "updated_by" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "motor_body_type_pkey" PRIMARY KEY ("ipl_body_type_id")
);

-- CreateTable
CREATE TABLE "public"."motor_body_style" (
    "ipl_body_style_id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "ipl_body_type_id" TEXT NOT NULL,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "deleted" BOOLEAN NOT NULL DEFAULT false,
    "created_by" TEXT NOT NULL,
    "updated_by" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "motor_body_style_pkey" PRIMARY KEY ("ipl_body_style_id")
);

-- CreateTable
CREATE TABLE "public"."motor_key_value_category" (
    "id" BIGSERIAL NOT NULL,
    "category_name" TEXT NOT NULL,
    "id_format" TEXT NOT NULL,
    "description" TEXT,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "deleted" BOOLEAN NOT NULL DEFAULT false,
    "created_by" TEXT NOT NULL,
    "updated_by" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "motor_key_value_category_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."motor_key_value_store" (
    "iplId" BIGSERIAL NOT NULL,
    "category_id" BIGINT NOT NULL,
    "key_name" TEXT NOT NULL,
    "value_text" TEXT,
    "parent_key_id" BIGINT,
    "sort_order" INTEGER NOT NULL DEFAULT 0,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "deleted" BOOLEAN NOT NULL DEFAULT false,
    "created_by" TEXT,
    "updated_by" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "motor_key_value_store_pkey" PRIMARY KEY ("iplId")
);

-- CreateTable
CREATE TABLE "public"."general_key_value_category" (
    "id" BIGSERIAL NOT NULL,
    "category_name" TEXT NOT NULL,
    "id_format" TEXT NOT NULL,
    "description" TEXT,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "deleted" BOOLEAN NOT NULL DEFAULT false,
    "created_by" TEXT NOT NULL,
    "updated_by" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "general_key_value_category_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."general_key_value_store" (
    "iplId" BIGSERIAL NOT NULL,
    "category_id" BIGINT NOT NULL,
    "key_name" TEXT NOT NULL,
    "value_text" TEXT,
    "parent_key_id" BIGINT,
    "sort_order" INTEGER NOT NULL DEFAULT 0,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "deleted" BOOLEAN NOT NULL DEFAULT false,
    "created_by" TEXT,
    "updated_by" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "general_key_value_store_pkey" PRIMARY KEY ("iplId")
);

-- CreateTable
CREATE TABLE "public"."general_insurer_master" (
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

    CONSTRAINT "general_insurer_master_pkey" PRIMARY KEY ("ipl_insurer_id")
);

-- CreateIndex
CREATE INDEX "idx_body_type_is_active_deleted" ON "public"."motor_body_type"("active", "deleted");

-- CreateIndex
CREATE INDEX "idx_body_style_is_active_deleted" ON "public"."motor_body_style"("active", "deleted");

-- CreateIndex
CREATE UNIQUE INDEX "motor_key_value_category_category_name_key" ON "public"."motor_key_value_category"("category_name");

-- CreateIndex
CREATE INDEX "idx_kvc_is_active_deleted" ON "public"."motor_key_value_category"("active", "deleted");

-- CreateIndex
CREATE INDEX "idx_motor_kvs_hierarchy" ON "public"."motor_key_value_store"("category_id", "parent_key_id", "sort_order");

-- CreateIndex
CREATE INDEX "idx_motor_kvs_category_order" ON "public"."motor_key_value_store"("category_id", "sort_order");

-- CreateIndex
CREATE INDEX "idx_motor_kvs_is_active_deleted" ON "public"."motor_key_value_store"("active", "deleted");

-- CreateIndex
CREATE UNIQUE INDEX "motor_key_value_store_category_id_key_name_key" ON "public"."motor_key_value_store"("category_id", "key_name");

-- CreateIndex
CREATE UNIQUE INDEX "general_key_value_category_category_name_key" ON "public"."general_key_value_category"("category_name");

-- CreateIndex
CREATE INDEX "idx_gkvc_is_active_deleted" ON "public"."general_key_value_category"("active", "deleted");

-- CreateIndex
CREATE INDEX "idx_general_kvs_hierarchy" ON "public"."general_key_value_store"("category_id", "parent_key_id", "sort_order");

-- CreateIndex
CREATE INDEX "idx_kvs_general_category_order" ON "public"."general_key_value_store"("category_id", "sort_order");

-- CreateIndex
CREATE INDEX "idx_gkvs_is_active_deleted" ON "public"."general_key_value_store"("active", "deleted");

-- CreateIndex
CREATE UNIQUE INDEX "general_key_value_store_category_id_key_name_key" ON "public"."general_key_value_store"("category_id", "key_name");

-- CreateIndex
CREATE INDEX "idx_company_name" ON "public"."general_insurer_master"("company_name");

-- CreateIndex
CREATE INDEX "idx_company_code" ON "public"."general_insurer_master"("company_code");

-- CreateIndex
CREATE INDEX "idx_company_type" ON "public"."general_insurer_master"("company_type");

-- CreateIndex
CREATE INDEX "idx_insurer_is_active_deleted" ON "public"."general_insurer_master"("active", "deleted");

-- CreateIndex
CREATE INDEX "idx_make_is_active_deleted" ON "public"."motor_make"("active", "deleted");

-- CreateIndex
CREATE INDEX "idx_model_is_active_deleted" ON "public"."motor_model"("active", "deleted");

-- CreateIndex
CREATE INDEX "idx_rto_is_active_deleted" ON "public"."motor_rto"("active", "deleted");

-- CreateIndex
CREATE INDEX "idx_variant_is_active_deleted" ON "public"."motor_variant"("active", "deleted");

-- AddForeignKey
ALTER TABLE "public"."motor_body_style" ADD CONSTRAINT "motor_body_style_ipl_body_type_id_fkey" FOREIGN KEY ("ipl_body_type_id") REFERENCES "public"."motor_body_type"("ipl_body_type_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."motor_key_value_store" ADD CONSTRAINT "motor_key_value_store_category_id_fkey" FOREIGN KEY ("category_id") REFERENCES "public"."motor_key_value_category"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."motor_key_value_store" ADD CONSTRAINT "motor_key_value_store_parent_key_id_fkey" FOREIGN KEY ("parent_key_id") REFERENCES "public"."motor_key_value_store"("iplId") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."general_key_value_store" ADD CONSTRAINT "general_key_value_store_category_id_fkey" FOREIGN KEY ("category_id") REFERENCES "public"."general_key_value_category"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."general_key_value_store" ADD CONSTRAINT "general_key_value_store_parent_key_id_fkey" FOREIGN KEY ("parent_key_id") REFERENCES "public"."general_key_value_store"("iplId") ON DELETE SET NULL ON UPDATE CASCADE;
