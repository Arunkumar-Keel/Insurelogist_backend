-- AlterTable
ALTER TABLE "public"."leads" ADD COLUMN     "posp_type" TEXT;

-- CreateIndex
CREATE INDEX "leads_posp_id_posp_type_idx" ON "public"."leads"("posp_id", "posp_type");
