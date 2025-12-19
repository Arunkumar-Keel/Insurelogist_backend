-- AlterTable
ALTER TABLE "api_engine_key_value_store" ADD COLUMN     "code" TEXT;

-- CreateIndex
CREATE INDEX "api_engine_key_value_store_code_idx" ON "api_engine_key_value_store"("code");
