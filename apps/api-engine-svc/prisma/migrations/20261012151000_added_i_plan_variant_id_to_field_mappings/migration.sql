-- AlterTable
ALTER TABLE "field_mappings" ADD COLUMN     "i_plan_variant_id" TEXT;

-- CreateIndex
CREATE INDEX "field_mappings_i_plan_variant_id_idx" ON "field_mappings"("i_plan_variant_id");
