/*
  Warnings:

  - You are about to drop the column `data_source_type_id` on the `field_dictionary` table. All the data in the column will be lost.

*/
-- DropForeignKey
ALTER TABLE "public"."field_dictionary" DROP CONSTRAINT "field_dictionary_data_source_type_id_fkey";

-- AlterTable
ALTER TABLE "field_dictionary" DROP COLUMN "data_source_type_id",
ADD COLUMN     "data_source_type" TEXT;
