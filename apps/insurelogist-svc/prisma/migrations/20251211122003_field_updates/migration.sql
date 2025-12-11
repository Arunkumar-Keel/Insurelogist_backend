-- AlterTable
ALTER TABLE "public"."key_value_store" ADD COLUMN     "code" TEXT;

-- AlterTable
ALTER TABLE "public"."leads" ADD COLUMN     "disposition_id" TEXT,
ADD COLUMN     "remarks" TEXT;

-- CreateIndex
CREATE INDEX "key_value_category_code_idx" ON "public"."key_value_category"("code");

-- CreateIndex
CREATE INDEX "key_value_store_code_idx" ON "public"."key_value_store"("code");

-- CreateIndex
CREATE INDEX "leads_disposition_id_idx" ON "public"."leads"("disposition_id");

-- AddForeignKey
ALTER TABLE "public"."leads" ADD CONSTRAINT "leads_disposition_id_fkey" FOREIGN KEY ("disposition_id") REFERENCES "public"."key_value_store"("id") ON DELETE SET NULL ON UPDATE CASCADE;
