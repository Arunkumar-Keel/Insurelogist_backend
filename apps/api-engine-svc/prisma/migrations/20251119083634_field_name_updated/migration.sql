/*
  Warnings:

  - You are about to drop the column `workflow_category` on the `workflow_dictionary` table. All the data in the column will be lost.

*/
-- DropForeignKey
ALTER TABLE "public"."workflow_dictionary" DROP CONSTRAINT "workflow_dictionary_workflow_category_fkey";

-- AlterTable
ALTER TABLE "workflow_dictionary" DROP COLUMN "workflow_category",
ADD COLUMN     "workflow_category_id" TEXT;

-- AddForeignKey
ALTER TABLE "workflow_dictionary" ADD CONSTRAINT "workflow_dictionary_workflow_category_id_fkey" FOREIGN KEY ("workflow_category_id") REFERENCES "api_engine_key_value_store"("id") ON DELETE SET NULL ON UPDATE CASCADE;
