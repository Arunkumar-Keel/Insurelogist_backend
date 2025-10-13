/*
  Warnings:

  - You are about to drop the column `createdAt` on the `general_address_mapping` table. All the data in the column will be lost.
  - You are about to drop the column `createdBy` on the `general_address_mapping` table. All the data in the column will be lost.
  - You are about to drop the column `updatedAt` on the `general_address_mapping` table. All the data in the column will be lost.
  - You are about to drop the column `updatedBy` on the `general_address_mapping` table. All the data in the column will be lost.
  - You are about to drop the column `createdAt` on the `general_bank` table. All the data in the column will be lost.
  - You are about to drop the column `createdBy` on the `general_bank` table. All the data in the column will be lost.
  - You are about to drop the column `updatedAt` on the `general_bank` table. All the data in the column will be lost.
  - You are about to drop the column `updatedBy` on the `general_bank` table. All the data in the column will be lost.
  - You are about to drop the column `createdAt` on the `general_bank_branch` table. All the data in the column will be lost.
  - You are about to drop the column `createdBy` on the `general_bank_branch` table. All the data in the column will be lost.
  - You are about to drop the column `updatedAt` on the `general_bank_branch` table. All the data in the column will be lost.
  - You are about to drop the column `updatedBy` on the `general_bank_branch` table. All the data in the column will be lost.
  - You are about to drop the column `createdAt` on the `general_entity_type` table. All the data in the column will be lost.
  - You are about to drop the column `createdBy` on the `general_entity_type` table. All the data in the column will be lost.
  - You are about to drop the column `updatedAt` on the `general_entity_type` table. All the data in the column will be lost.
  - You are about to drop the column `updatedBy` on the `general_entity_type` table. All the data in the column will be lost.
  - You are about to drop the column `ipl_vehicle_category_id` on the `motor_model` table. All the data in the column will be lost.
  - You are about to drop the column `body_style_id` on the `motor_variant` table. All the data in the column will be lost.
  - You are about to drop the column `ipl_vehicle_category_id` on the `motor_variant` table. All the data in the column will be lost.
  - Added the required column `updated_at` to the `general_address_mapping` table without a default value. This is not possible if the table is not empty.
  - Added the required column `updated_at` to the `general_bank` table without a default value. This is not possible if the table is not empty.
  - Added the required column `updated_at` to the `general_bank_branch` table without a default value. This is not possible if the table is not empty.
  - Added the required column `updated_at` to the `general_entity_type` table without a default value. This is not possible if the table is not empty.
  - Added the required column `motor_category_id` to the `motor_model` table without a default value. This is not possible if the table is not empty.
  - Added the required column `motor_category_id` to the `motor_variant` table without a default value. This is not possible if the table is not empty.

*/
-- AlterTable
ALTER TABLE "general_address_mapping" DROP COLUMN "createdAt",
DROP COLUMN "createdBy",
DROP COLUMN "updatedAt",
DROP COLUMN "updatedBy",
ADD COLUMN     "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
ADD COLUMN     "created_by" TEXT,
ADD COLUMN     "updated_at" TIMESTAMP(3) NOT NULL,
ADD COLUMN     "updated_by" TEXT;

-- AlterTable
ALTER TABLE "general_bank" DROP COLUMN "createdAt",
DROP COLUMN "createdBy",
DROP COLUMN "updatedAt",
DROP COLUMN "updatedBy",
ADD COLUMN     "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
ADD COLUMN     "created_by" TEXT,
ADD COLUMN     "updated_at" TIMESTAMP(3) NOT NULL,
ADD COLUMN     "updated_by" TEXT;

-- AlterTable
ALTER TABLE "general_bank_branch" DROP COLUMN "createdAt",
DROP COLUMN "createdBy",
DROP COLUMN "updatedAt",
DROP COLUMN "updatedBy",
ADD COLUMN     "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
ADD COLUMN     "created_by" TEXT,
ADD COLUMN     "updated_at" TIMESTAMP(3) NOT NULL,
ADD COLUMN     "updated_by" TEXT;

-- AlterTable
ALTER TABLE "general_entity_type" DROP COLUMN "createdAt",
DROP COLUMN "createdBy",
DROP COLUMN "updatedAt",
DROP COLUMN "updatedBy",
ADD COLUMN     "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
ADD COLUMN     "created_by" TEXT,
ADD COLUMN     "updated_at" TIMESTAMP(3) NOT NULL,
ADD COLUMN     "updated_by" TEXT;

-- AlterTable
ALTER TABLE "motor_model" DROP COLUMN "ipl_vehicle_category_id",
ADD COLUMN     "ipl_motor_category_id" TEXT,
ADD COLUMN     "motor_category_id" TEXT NOT NULL,
ALTER COLUMN "ipl_make_id" DROP NOT NULL;

-- AlterTable
ALTER TABLE "motor_variant" DROP COLUMN "body_style_id",
DROP COLUMN "ipl_vehicle_category_id",
ADD COLUMN     "ipl_body_type_id" TEXT,
ADD COLUMN     "ipl_fuel_type_id" TEXT,
ADD COLUMN     "ipl_motor_category_id" TEXT,
ADD COLUMN     "motor_category_id" TEXT NOT NULL,
ALTER COLUMN "ipl_model_id" DROP NOT NULL,
ALTER COLUMN "iib_code" DROP NOT NULL,
ALTER COLUMN "wheels" DROP NOT NULL;

-- CreateTable
CREATE TABLE "general_category_relation" (
    "id" TEXT NOT NULL,
    "child_category_id" TEXT NOT NULL,
    "parent_category_id" TEXT NOT NULL,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "general_category_relation_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "motor_category_relation" (
    "id" TEXT NOT NULL,
    "child_category_id" TEXT NOT NULL,
    "parent_category_id" TEXT NOT NULL,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "motor_category_relation_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "general_category_relation_child_category_id_parent_category_key" ON "general_category_relation"("child_category_id", "parent_category_id");

-- CreateIndex
CREATE UNIQUE INDEX "motor_category_relation_child_category_id_parent_category_i_key" ON "motor_category_relation"("child_category_id", "parent_category_id");

-- AddForeignKey
ALTER TABLE "general_category_relation" ADD CONSTRAINT "general_category_relation_child_category_id_fkey" FOREIGN KEY ("child_category_id") REFERENCES "general_key_value_category"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "general_category_relation" ADD CONSTRAINT "general_category_relation_parent_category_id_fkey" FOREIGN KEY ("parent_category_id") REFERENCES "general_key_value_category"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "motor_model" ADD CONSTRAINT "motor_model_motor_category_id_fkey" FOREIGN KEY ("motor_category_id") REFERENCES "general_key_value_store"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "motor_variant" ADD CONSTRAINT "motor_variant_motor_category_id_fkey" FOREIGN KEY ("motor_category_id") REFERENCES "general_key_value_store"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "motor_category_relation" ADD CONSTRAINT "motor_category_relation_child_category_id_fkey" FOREIGN KEY ("child_category_id") REFERENCES "motor_key_value_category"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "motor_category_relation" ADD CONSTRAINT "motor_category_relation_parent_category_id_fkey" FOREIGN KEY ("parent_category_id") REFERENCES "motor_key_value_category"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
