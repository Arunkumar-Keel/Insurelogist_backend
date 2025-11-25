-- AddForeignKey
ALTER TABLE "api_operations" ADD CONSTRAINT "api_operations_request_schema_id_fkey" FOREIGN KEY ("request_schema_id") REFERENCES "schemas"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "api_operations" ADD CONSTRAINT "api_operations_response_schema_id_fkey" FOREIGN KEY ("response_schema_id") REFERENCES "schemas"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "api_operations" ADD CONSTRAINT "api_operations_notification_schema_id_fkey" FOREIGN KEY ("notification_schema_id") REFERENCES "schemas"("id") ON DELETE SET NULL ON UPDATE CASCADE;
