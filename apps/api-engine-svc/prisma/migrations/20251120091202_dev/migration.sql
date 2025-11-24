-- AddForeignKey
ALTER TABLE "workflow_dictionary" ADD CONSTRAINT "workflow_dictionary_workflow_category_fkey" FOREIGN KEY ("workflow_category") REFERENCES "api_engine_key_value_store"("id") ON DELETE SET NULL ON UPDATE CASCADE;
