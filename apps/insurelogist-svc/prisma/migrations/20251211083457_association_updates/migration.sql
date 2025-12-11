-- AddForeignKey
ALTER TABLE "leads" ADD CONSTRAINT "leads_source_type_id_fkey" FOREIGN KEY ("source_type_id") REFERENCES "key_value_store"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "leads" ADD CONSTRAINT "leads_status_id_fkey" FOREIGN KEY ("status_id") REFERENCES "key_value_store"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
