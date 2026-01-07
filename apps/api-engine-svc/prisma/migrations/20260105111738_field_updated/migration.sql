-- DropForeignKey
ALTER TABLE "public"."field_mappings" DROP CONSTRAINT "field_mappings_field_id_fkey";

-- AlterTable
ALTER TABLE "field_dictionary" ADD COLUMN     "data_source_config" JSONB,
ADD COLUMN     "data_source_type_id" TEXT;

-- AlterTable
ALTER TABLE "field_mappings" ADD COLUMN     "is_external_only_field" BOOLEAN NOT NULL DEFAULT false,
ALTER COLUMN "field_id" DROP NOT NULL;

-- AddForeignKey
ALTER TABLE "field_dictionary" ADD CONSTRAINT "field_dictionary_data_source_type_id_fkey" FOREIGN KEY ("data_source_type_id") REFERENCES "api_engine_key_value_store"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "field_mappings" ADD CONSTRAINT "field_mappings_field_id_fkey" FOREIGN KEY ("field_id") REFERENCES "field_dictionary"("id") ON DELETE SET NULL ON UPDATE CASCADE;
