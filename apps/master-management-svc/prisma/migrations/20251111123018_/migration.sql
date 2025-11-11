/*
  Warnings:

  - You are about to drop the `audit_logs` table. If the table is not empty, all the data it contains will be lost.

*/
-- DropForeignKey
ALTER TABLE "public"."motor_model" DROP CONSTRAINT "motor_model_motor_category_id_fkey";

-- DropForeignKey
ALTER TABLE "public"."motor_variant" DROP CONSTRAINT "motor_variant_motor_category_id_fkey";

-- DropIndex
DROP INDEX "public"."general_addon_name_is_deleted_key";

-- DropIndex
DROP INDEX "public"."general_address_mapping_entity_id_entity_type_id_address_id_key";

-- DropIndex
DROP INDEX "public"."general_bank_name_is_deleted_key";

-- DropIndex
DROP INDEX "public"."general_bank_branch_bank_id_name_code_is_deleted_key";

-- DropIndex
DROP INDEX "public"."general_category_relation_child_category_id_parent_category_key";

-- DropIndex
DROP INDEX "public"."general_city_district_id_name_is_deleted_key";

-- DropIndex
DROP INDEX "public"."general_contact_entity_type_id_entity_id_contact_type_prima_key";

-- DropIndex
DROP INDEX "public"."general_contact_entity_type_id_entity_id_contact_type_value_key";

-- DropIndex
DROP INDEX "public"."general_country_name_code_is_deleted_key";

-- DropIndex
DROP INDEX "public"."general_coverage_name_is_deleted_key";

-- DropIndex
DROP INDEX "public"."general_discount_name_is_deleted_key";

-- DropIndex
DROP INDEX "public"."general_district_state_id_name_is_deleted_key";

-- DropIndex
DROP INDEX "public"."general_entity_type_name_is_deleted_key";

-- DropIndex
DROP INDEX "public"."general_financer_list_name_is_deleted_key";

-- DropIndex
DROP INDEX "public"."general_insurer_company_name_is_deleted_key";

-- DropIndex
DROP INDEX "public"."general_key_value_category_category_name_is_deleted_key";

-- DropIndex
DROP INDEX "public"."general_key_value_store_category_id_key_name_is_deleted_key";

-- DropIndex
DROP INDEX "public"."general_pincode_pincode_city_id_is_deleted_key";

-- DropIndex
DROP INDEX "public"."general_product_addon_map_product_id_addon_id_is_deleted_key";

-- DropIndex
DROP INDEX "public"."general_product_coverage_map_product_id_coverage_id_is_dele_key";

-- DropIndex
DROP INDEX "public"."general_product_discount_map_product_id_discount_id_is_dele_key";

-- DropIndex
DROP INDEX "public"."general_state_country_id_code_is_deleted_key";

-- DropIndex
DROP INDEX "public"."general_state_country_id_name_is_deleted_key";

-- DropIndex
DROP INDEX "public"."motor_body_style_name_motor_body_type_id_is_deleted_key";

-- DropIndex
DROP INDEX "public"."motor_body_type_name_is_deleted_key";

-- DropIndex
DROP INDEX "public"."motor_category_relation_child_category_id_parent_category_i_key";

-- DropIndex
DROP INDEX "public"."motor_key_value_category_category_name_is_deleted_key";

-- DropIndex
DROP INDEX "public"."motor_key_value_store_category_id_key_name_is_deleted_key";

-- DropIndex
DROP INDEX "public"."motor_make_name_is_deleted_key";

-- DropIndex
DROP INDEX "public"."motor_model_name_motor_make_id_is_deleted_key";

-- DropIndex
DROP INDEX "public"."motor_rto_name_is_deleted_key";

-- DropIndex
DROP INDEX "public"."motor_variant_name_motor_model_id_is_deleted_key";

-- DropTable
DROP TABLE "public"."audit_logs";

-- AddForeignKey
ALTER TABLE "motor_model" ADD CONSTRAINT "motor_model_motor_category_id_fkey" FOREIGN KEY ("motor_category_id") REFERENCES "general_key_value_store"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "motor_variant" ADD CONSTRAINT "motor_variant_motor_category_id_fkey" FOREIGN KEY ("motor_category_id") REFERENCES "general_key_value_store"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
