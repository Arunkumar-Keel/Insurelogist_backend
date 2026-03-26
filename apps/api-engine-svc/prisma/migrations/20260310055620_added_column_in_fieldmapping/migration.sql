-- AlterTable
ALTER TABLE "field_mappings" ADD COLUMN     "array_depth" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "array_metadata" JSONB,
ADD COLUMN     "is_array_mapping" BOOLEAN NOT NULL DEFAULT false;

-- CreateIndex
CREATE INDEX "idx_field_dictionary_name" ON "field_dictionary"("name");

-- CreateIndex
CREATE INDEX "idx_field_mapping_is_array" ON "field_mappings"("is_array_mapping");

-- CreateIndex
CREATE INDEX "idx_field_mapping_array_depth" ON "field_mappings"("array_depth");
