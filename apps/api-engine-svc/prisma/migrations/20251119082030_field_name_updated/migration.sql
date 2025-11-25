/*
  Warnings:

  - You are about to drop the column `transform_fn` on the `field_mappings` table. All the data in the column will be lost.

*/
-- DropForeignKey
ALTER TABLE "public"."field_mappings" DROP CONSTRAINT "field_mappings_transform_fn_fkey";

-- DropIndex
DROP INDEX "public"."field_mappings_transform_fn_idx";

-- AlterTable
ALTER TABLE "field_mappings" DROP COLUMN "transform_fn",
ADD COLUMN     "transform_fn_id" TEXT;

-- CreateIndex
CREATE INDEX "field_mappings_transform_fn_id_idx" ON "field_mappings"("transform_fn_id");

-- AddForeignKey
ALTER TABLE "field_mappings" ADD CONSTRAINT "field_mappings_transform_fn_id_fkey" FOREIGN KEY ("transform_fn_id") REFERENCES "transform_fn_dictionary"("id") ON DELETE SET NULL ON UPDATE CASCADE;
