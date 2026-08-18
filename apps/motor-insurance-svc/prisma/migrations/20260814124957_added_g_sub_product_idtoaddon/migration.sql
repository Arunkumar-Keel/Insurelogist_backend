-- AlterTable
ALTER TABLE "insurer_addon_map" ADD COLUMN     "g_sub_product_id" TEXT;

-- CreateIndex
CREATE INDEX "insurer_addon_map_g_sub_product_id_idx" ON "insurer_addon_map"("g_sub_product_id");
