/*
  Warnings:

  - Made the column `g_product_id` on table `insurer_product_registry` required. This step will fail if there are existing NULL values in that column.

*/
-- DropForeignKey
ALTER TABLE "public"."workflow_dictionary" DROP CONSTRAINT "workflow_dictionary_i_registry_id_fkey";

-- AlterTable
ALTER TABLE "api_registry" ADD COLUMN     "g_sub_product_id" TEXT;

-- AlterTable
ALTER TABLE "field_dictionary" ADD COLUMN     "g_sub_product_id" TEXT;

-- AlterTable
ALTER TABLE "insurer_product_registry" ALTER COLUMN "g_product_id" SET NOT NULL;

-- AlterTable
ALTER TABLE "schemas" ADD COLUMN     "g_sub_product_id" TEXT;

-- AlterTable
ALTER TABLE "workflow_dictionary" ADD COLUMN     "g_sub_product_id" TEXT,
ALTER COLUMN "i_registry_id" DROP NOT NULL;

-- AddForeignKey
ALTER TABLE "workflow_dictionary" ADD CONSTRAINT "workflow_dictionary_i_registry_id_fkey" FOREIGN KEY ("i_registry_id") REFERENCES "insurer_registry"("id") ON DELETE SET NULL ON UPDATE CASCADE;
