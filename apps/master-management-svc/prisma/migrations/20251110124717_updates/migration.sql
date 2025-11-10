/*
  Warnings:

  - A unique constraint covering the columns `[pincode,is_deleted]` on the table `general_pincode` will be added. If there are existing duplicate values, this will fail.

*/
-- DropForeignKey
ALTER TABLE "public"."motor_model" DROP CONSTRAINT "motor_model_motor_category_id_fkey";

-- DropForeignKey
ALTER TABLE "public"."motor_variant" DROP CONSTRAINT "motor_variant_motor_category_id_fkey";

-- DropIndex
DROP INDEX "public"."general_country_name_code_is_deleted_key";

-- DropIndex
DROP INDEX "public"."general_pincode_pincode_city_id_is_deleted_key";

-- CreateIndex
CREATE UNIQUE INDEX "general_pincode_pincode_is_deleted_key" ON "general_pincode"("pincode", "is_deleted");

-- AddForeignKey
ALTER TABLE "motor_model" ADD CONSTRAINT "motor_model_motor_category_id_fkey" FOREIGN KEY ("motor_category_id") REFERENCES "general_key_value_store"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "motor_variant" ADD CONSTRAINT "motor_variant_motor_category_id_fkey" FOREIGN KEY ("motor_category_id") REFERENCES "general_key_value_store"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
