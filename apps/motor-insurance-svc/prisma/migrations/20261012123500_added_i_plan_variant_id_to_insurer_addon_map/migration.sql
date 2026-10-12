-- AlterTable
ALTER TABLE "insurer_addon_map" ADD COLUMN "i_plan_variant_id" TEXT;

-- CreateIndex
CREATE INDEX "insurer_addon_map_i_plan_variant_id_idx" ON "insurer_addon_map"("i_plan_variant_id");

-- AddForeignKey
ALTER TABLE "insurer_addon_map" ADD CONSTRAINT "insurer_addon_map_i_plan_variant_id_fkey" FOREIGN KEY ("i_plan_variant_id") REFERENCES "insurer_sub_product_variant"("id") ON DELETE SET NULL ON UPDATE CASCADE;
