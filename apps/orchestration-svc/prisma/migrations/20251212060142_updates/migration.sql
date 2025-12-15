-- AlterTable
ALTER TABLE "public"."orchest_key_value_store" ADD COLUMN     "code" TEXT;

-- CreateIndex
CREATE INDEX "orchest_key_value_store_code_idx" ON "public"."orchest_key_value_store"("code");
