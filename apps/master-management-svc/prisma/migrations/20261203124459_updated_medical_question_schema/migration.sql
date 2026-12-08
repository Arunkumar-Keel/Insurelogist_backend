/*
  Warnings:

  - You are about to drop the column `parent_id` on the `general_medical_question` table. All the data in the column will be lost.
  - A unique constraint covering the columns `[code]` on the table `general_medical_question` will be added. If there are existing duplicate values, this will fail.
  - Added the required column `code` to the `general_medical_question` table without a default value. This is not possible if the table is not empty.
  - Changed the type of `question_type` on the `general_medical_question` table. No cast exists, the column would be dropped and recreated, which cannot be done if there is data, since the column is required.
  - Changed the type of `data_type` on the `general_medical_question` table. No cast exists, the column would be dropped and recreated, which cannot be done if there is data, since the column is required.

*/
-- CreateEnum
CREATE TYPE "QuestionCategory" AS ENUM ('MEDICAL', 'HABIT', 'LIFESTYLE', 'FAMILY_HISTORY', 'OCCUPATION');

-- CreateEnum
CREATE TYPE "QuestionScope" AS ENUM ('INSURED', 'PROPOSAL');

-- CreateEnum
CREATE TYPE "QuestionType" AS ENUM ('SINGLE_CHOICE', 'MULTI_CHOICE', 'BOOLEAN', 'TEXT', 'NUMBER', 'DATE', 'GROUP');

-- CreateEnum
CREATE TYPE "DataType" AS ENUM ('STRING', 'NUMBER', 'BOOLEAN', 'DATE', 'JSON');

-- DropForeignKey
ALTER TABLE "public"."general_medical_question" DROP CONSTRAINT "general_medical_question_parent_id_fkey";

-- DropIndex
DROP INDEX "public"."general_medical_question_parent_id_idx";

-- AlterTable
ALTER TABLE "general_medical_question" DROP COLUMN "parent_id",
ADD COLUMN     "applicability_rule" JSONB,
ADD COLUMN     "category" "QuestionCategory" NOT NULL DEFAULT 'MEDICAL',
ADD COLUMN     "code" TEXT NOT NULL,
ADD COLUMN     "is_repeatable" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "scope" "QuestionScope" NOT NULL DEFAULT 'INSURED',
ADD COLUMN     "validation" JSONB,
ADD COLUMN     "version" TEXT NOT NULL DEFAULT '1',
DROP COLUMN "question_type",
ADD COLUMN     "question_type" "QuestionType" NOT NULL,
DROP COLUMN "data_type",
ADD COLUMN     "data_type" "DataType" NOT NULL;

-- CreateTable
CREATE TABLE "general_question_option" (
    "id" TEXT NOT NULL,
    "question_id" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "label" TEXT NOT NULL,
    "sort_order" INTEGER NOT NULL DEFAULT 0,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "is_deleted" BOOLEAN NOT NULL DEFAULT false,
    "created_by" TEXT,
    "updated_by" TEXT,
    "deleted_by" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    "deleted_at" TIMESTAMP(3),

    CONSTRAINT "general_question_option_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "general_medical_question_map" (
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

    CONSTRAINT "general_medical_question_map_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "general_question_option_question_id_sort_order_idx" ON "general_question_option"("question_id", "sort_order");

-- CreateIndex
CREATE INDEX "general_question_option_is_active_is_deleted_idx" ON "general_question_option"("is_active", "is_deleted");

-- CreateIndex
CREATE UNIQUE INDEX "general_question_option_question_id_code_key" ON "general_question_option"("question_id", "code");

-- CreateIndex
CREATE INDEX "general_medical_question_map_parent_id_sort_order_idx" ON "general_medical_question_map"("parent_id", "sort_order");

-- CreateIndex
CREATE INDEX "general_medical_question_map_child_id_idx" ON "general_medical_question_map"("child_id");

-- CreateIndex
CREATE INDEX "general_medical_question_map_is_active_is_deleted_idx" ON "general_medical_question_map"("is_active", "is_deleted");

-- CreateIndex
CREATE UNIQUE INDEX "general_medical_question_map_parent_id_child_id_key" ON "general_medical_question_map"("parent_id", "child_id");

-- CreateIndex
CREATE UNIQUE INDEX "general_medical_question_code_key" ON "general_medical_question"("code");

-- CreateIndex
CREATE INDEX "general_medical_question_category_scope_is_active_is_delete_idx" ON "general_medical_question"("category", "scope", "is_active", "is_deleted");

-- AddForeignKey
ALTER TABLE "general_question_option" ADD CONSTRAINT "general_question_option_question_id_fkey" FOREIGN KEY ("question_id") REFERENCES "general_medical_question"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "general_medical_question_map" ADD CONSTRAINT "general_medical_question_map_parent_id_fkey" FOREIGN KEY ("parent_id") REFERENCES "general_medical_question"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "general_medical_question_map" ADD CONSTRAINT "general_medical_question_map_child_id_fkey" FOREIGN KEY ("child_id") REFERENCES "general_medical_question"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
