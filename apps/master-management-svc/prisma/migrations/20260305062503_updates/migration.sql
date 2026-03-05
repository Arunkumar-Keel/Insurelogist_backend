-- AddForeignKey
ALTER TABLE "motor_make" ADD CONSTRAINT "motor_make_motor_category_id_fkey" FOREIGN KEY ("motor_category_id") REFERENCES "general_key_value_store"("id") ON DELETE SET NULL ON UPDATE CASCADE;
