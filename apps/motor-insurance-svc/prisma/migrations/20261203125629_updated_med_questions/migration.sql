/*
  Warnings:

  - You are about to drop the column `g_question_id` on the `insurer_medical_question` table. All the data in the column will be lost.

*/
-- DropIndex
DROP INDEX "public"."insurer_medical_question_g_question_id_idx";

-- AlterTable
ALTER TABLE "insurer_medical_question" DROP COLUMN "g_question_id",
ADD COLUMN     "effective_from" TIMESTAMP(3),
ADD COLUMN     "effective_to" TIMESTAMP(3),
ADD COLUMN     "is_repeatable" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "validation" JSONB,
ADD COLUMN     "version" TEXT NOT NULL DEFAULT '1';

-- AlterTable
ALTER TABLE "insurer_medical_question_map" ADD COLUMN     "applicability_rule" JSONB,
ADD COLUMN     "is_mandatory" BOOLEAN,
ADD COLUMN     "scope_key" TEXT NOT NULL DEFAULT 'PROPOSAL';

-- CreateTable
CREATE TABLE "insurer_question_general_map" (
    "id" TEXT NOT NULL,
    "i_question_id" TEXT NOT NULL,
    "g_question_id" TEXT NOT NULL,
    "is_primary" BOOLEAN NOT NULL DEFAULT true,
    "sort_order" INTEGER NOT NULL DEFAULT 0,
    "transform_rule" JSONB,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "is_deleted" BOOLEAN NOT NULL DEFAULT false,
    "created_by" TEXT,
    "updated_by" TEXT,
    "deleted_by" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    "deleted_at" TIMESTAMP(3),

    CONSTRAINT "insurer_question_general_map_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "insurer_medical_question_link" (
    "id" TEXT NOT NULL,
    "parent_id" TEXT NOT NULL,
    "child_id" TEXT NOT NULL,
    "sort_order" INTEGER NOT NULL DEFAULT 0,
    "is_mandatory" BOOLEAN NOT NULL DEFAULT false,
    "condition" JSONB,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "is_deleted" BOOLEAN NOT NULL DEFAULT false,
    "created_by" TEXT,
    "updated_by" TEXT,
    "deleted_by" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    "deleted_at" TIMESTAMP(3),

    CONSTRAINT "insurer_medical_question_link_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "insurer_option_map" (
    "id" TEXT NOT NULL,
    "i_question_id" TEXT NOT NULL,
    "g_option_id" TEXT,
    "insurer_option_code" TEXT NOT NULL,
    "insurer_option_label" TEXT,
    "sort_order" INTEGER NOT NULL DEFAULT 0,
    "is_default" BOOLEAN NOT NULL DEFAULT false,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "is_deleted" BOOLEAN NOT NULL DEFAULT false,
    "created_by" TEXT,
    "updated_by" TEXT,
    "deleted_by" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    "deleted_at" TIMESTAMP(3),

    CONSTRAINT "insurer_option_map_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "insurer_question_general_map_g_question_id_idx" ON "insurer_question_general_map"("g_question_id");

-- CreateIndex
CREATE INDEX "insurer_question_general_map_i_question_id_idx" ON "insurer_question_general_map"("i_question_id");

-- CreateIndex
CREATE INDEX "insurer_question_general_map_is_active_is_deleted_idx" ON "insurer_question_general_map"("is_active", "is_deleted");

-- CreateIndex
CREATE UNIQUE INDEX "insurer_question_general_map_i_question_id_g_question_id_key" ON "insurer_question_general_map"("i_question_id", "g_question_id");

-- CreateIndex
CREATE INDEX "insurer_medical_question_link_parent_id_sort_order_idx" ON "insurer_medical_question_link"("parent_id", "sort_order");

-- CreateIndex
CREATE INDEX "insurer_medical_question_link_child_id_idx" ON "insurer_medical_question_link"("child_id");

-- CreateIndex
CREATE INDEX "insurer_medical_question_link_is_active_is_deleted_idx" ON "insurer_medical_question_link"("is_active", "is_deleted");

-- CreateIndex
CREATE UNIQUE INDEX "insurer_medical_question_link_parent_id_child_id_key" ON "insurer_medical_question_link"("parent_id", "child_id");

-- CreateIndex
CREATE INDEX "insurer_option_map_g_option_id_idx" ON "insurer_option_map"("g_option_id");

-- CreateIndex
CREATE INDEX "insurer_option_map_i_question_id_idx" ON "insurer_option_map"("i_question_id");

-- CreateIndex
CREATE INDEX "insurer_option_map_is_active_is_deleted_idx" ON "insurer_option_map"("is_active", "is_deleted");

-- CreateIndex
CREATE UNIQUE INDEX "insurer_option_map_i_question_id_insurer_option_code_key" ON "insurer_option_map"("i_question_id", "insurer_option_code");

-- CreateIndex
CREATE INDEX "insurer_medical_question_g_insurer_id_insurer_question_code_idx" ON "insurer_medical_question"("g_insurer_id", "insurer_question_code", "version");

-- CreateIndex
CREATE INDEX "insurer_medical_question_map_g_product_id_g_sub_product_id__idx" ON "insurer_medical_question_map"("g_product_id", "g_sub_product_id", "i_plan_variant_id", "scope_key", "sort_order");

-- AddForeignKey
ALTER TABLE "insurer_question_general_map" ADD CONSTRAINT "insurer_question_general_map_i_question_id_fkey" FOREIGN KEY ("i_question_id") REFERENCES "insurer_medical_question"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "insurer_medical_question_link" ADD CONSTRAINT "insurer_medical_question_link_parent_id_fkey" FOREIGN KEY ("parent_id") REFERENCES "insurer_medical_question"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "insurer_medical_question_link" ADD CONSTRAINT "insurer_medical_question_link_child_id_fkey" FOREIGN KEY ("child_id") REFERENCES "insurer_medical_question"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "insurer_option_map" ADD CONSTRAINT "insurer_option_map_i_question_id_fkey" FOREIGN KEY ("i_question_id") REFERENCES "insurer_medical_question"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
