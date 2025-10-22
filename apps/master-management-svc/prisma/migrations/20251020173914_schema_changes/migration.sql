/*
  Warnings:

  - You are about to drop the column `active` on the `general_addon` table. All the data in the column will be lost.
  - You are about to drop the column `deleted` on the `general_addon` table. All the data in the column will be lost.
  - You are about to drop the column `ipl_addon_id` on the `general_addon` table. All the data in the column will be lost.
  - You are about to drop the column `active` on the `general_address` table. All the data in the column will be lost.
  - You are about to drop the column `country_id` on the `general_address` table. All the data in the column will be lost.
  - You are about to drop the column `deleted` on the `general_address` table. All the data in the column will be lost.
  - You are about to drop the column `district_id` on the `general_address` table. All the data in the column will be lost.
  - You are about to drop the column `pin_code_id` on the `general_address` table. All the data in the column will be lost.
  - You are about to drop the column `state_id` on the `general_address` table. All the data in the column will be lost.
  - You are about to drop the column `active` on the `general_address_mapping` table. All the data in the column will be lost.
  - You are about to drop the column `deleted` on the `general_address_mapping` table. All the data in the column will be lost.
  - You are about to drop the column `active` on the `general_bank` table. All the data in the column will be lost.
  - You are about to drop the column `deleted` on the `general_bank` table. All the data in the column will be lost.
  - You are about to drop the column `ipl_bank_id` on the `general_bank` table. All the data in the column will be lost.
  - You are about to drop the column `active` on the `general_bank_branch` table. All the data in the column will be lost.
  - You are about to drop the column `deleted` on the `general_bank_branch` table. All the data in the column will be lost.
  - You are about to drop the column `ipl_bank_branch_id` on the `general_bank_branch` table. All the data in the column will be lost.
  - You are about to drop the column `ipl_bank_id` on the `general_bank_branch` table. All the data in the column will be lost.
  - You are about to drop the column `active` on the `general_category_relation` table. All the data in the column will be lost.
  - You are about to drop the column `active` on the `general_city` table. All the data in the column will be lost.
  - You are about to drop the column `deleted` on the `general_city` table. All the data in the column will be lost.
  - You are about to drop the column `ipl_city_id` on the `general_city` table. All the data in the column will be lost.
  - You are about to drop the column `ipl_district_id` on the `general_city` table. All the data in the column will be lost.
  - You are about to drop the column `active` on the `general_contact` table. All the data in the column will be lost.
  - You are about to drop the column `contact_type_id` on the `general_contact` table. All the data in the column will be lost.
  - You are about to drop the column `deleted` on the `general_contact` table. All the data in the column will be lost.
  - You are about to drop the column `active` on the `general_country` table. All the data in the column will be lost.
  - You are about to drop the column `deleted` on the `general_country` table. All the data in the column will be lost.
  - You are about to drop the column `ipl_country_id` on the `general_country` table. All the data in the column will be lost.
  - You are about to drop the column `active` on the `general_coverage` table. All the data in the column will be lost.
  - You are about to drop the column `deleted` on the `general_coverage` table. All the data in the column will be lost.
  - You are about to drop the column `ipl_coverage_id` on the `general_coverage` table. All the data in the column will be lost.
  - You are about to drop the column `ipl_coverage_type_id` on the `general_coverage` table. All the data in the column will be lost.
  - You are about to drop the column `active` on the `general_discount` table. All the data in the column will be lost.
  - You are about to drop the column `deleted` on the `general_discount` table. All the data in the column will be lost.
  - You are about to drop the column `ipl_discount_id` on the `general_discount` table. All the data in the column will be lost.
  - You are about to drop the column `active` on the `general_district` table. All the data in the column will be lost.
  - You are about to drop the column `deleted` on the `general_district` table. All the data in the column will be lost.
  - You are about to drop the column `ipl_district_id` on the `general_district` table. All the data in the column will be lost.
  - You are about to drop the column `ipl_state_id` on the `general_district` table. All the data in the column will be lost.
  - You are about to drop the column `active` on the `general_entity_type` table. All the data in the column will be lost.
  - You are about to drop the column `deleted` on the `general_entity_type` table. All the data in the column will be lost.
  - You are about to drop the column `active` on the `general_financer_list` table. All the data in the column will be lost.
  - You are about to drop the column `deleted` on the `general_financer_list` table. All the data in the column will be lost.
  - You are about to drop the column `ipl_financer_id` on the `general_financer_list` table. All the data in the column will be lost.
  - You are about to drop the column `active` on the `general_insurer` table. All the data in the column will be lost.
  - You are about to drop the column `deleted` on the `general_insurer` table. All the data in the column will be lost.
  - You are about to drop the column `ipl_insurer_id` on the `general_insurer` table. All the data in the column will be lost.
  - You are about to drop the column `ipl_integrated` on the `general_insurer` table. All the data in the column will be lost.
  - You are about to drop the column `active` on the `general_key_value_category` table. All the data in the column will be lost.
  - You are about to drop the column `deleted` on the `general_key_value_category` table. All the data in the column will be lost.
  - You are about to drop the column `ipl_id_format` on the `general_key_value_category` table. All the data in the column will be lost.
  - You are about to drop the column `active` on the `general_key_value_store` table. All the data in the column will be lost.
  - You are about to drop the column `deleted` on the `general_key_value_store` table. All the data in the column will be lost.
  - You are about to drop the column `ipl_id` on the `general_key_value_store` table. All the data in the column will be lost.
  - You are about to drop the column `active` on the `general_pincode` table. All the data in the column will be lost.
  - You are about to drop the column `country_id` on the `general_pincode` table. All the data in the column will be lost.
  - You are about to drop the column `deleted` on the `general_pincode` table. All the data in the column will be lost.
  - You are about to drop the column `district_id` on the `general_pincode` table. All the data in the column will be lost.
  - You are about to drop the column `ipl_city_id` on the `general_pincode` table. All the data in the column will be lost.
  - You are about to drop the column `ipl_country_id` on the `general_pincode` table. All the data in the column will be lost.
  - You are about to drop the column `ipl_district_id` on the `general_pincode` table. All the data in the column will be lost.
  - You are about to drop the column `ipl_state_id` on the `general_pincode` table. All the data in the column will be lost.
  - You are about to drop the column `pin_code` on the `general_pincode` table. All the data in the column will be lost.
  - You are about to drop the column `state_id` on the `general_pincode` table. All the data in the column will be lost.
  - You are about to drop the column `ipl_policy_type_id` on the `general_product_addon_map` table. All the data in the column will be lost.
  - You are about to drop the column `ipl_product_id` on the `general_product_addon_map` table. All the data in the column will be lost.
  - You are about to drop the column `ipl_policy_type_id` on the `general_product_coverage_map` table. All the data in the column will be lost.
  - You are about to drop the column `ipl_product_id` on the `general_product_coverage_map` table. All the data in the column will be lost.
  - You are about to drop the column `ipl_policy_type_id` on the `general_product_discount_map` table. All the data in the column will be lost.
  - You are about to drop the column `ipl_product_id` on the `general_product_discount_map` table. All the data in the column will be lost.
  - You are about to drop the column `active` on the `general_state` table. All the data in the column will be lost.
  - You are about to drop the column `deleted` on the `general_state` table. All the data in the column will be lost.
  - You are about to drop the column `ipl_country_id` on the `general_state` table. All the data in the column will be lost.
  - You are about to drop the column `ipl_state_id` on the `general_state` table. All the data in the column will be lost.
  - You are about to drop the column `active` on the `motor_body_style` table. All the data in the column will be lost.
  - You are about to drop the column `deleted` on the `motor_body_style` table. All the data in the column will be lost.
  - You are about to drop the column `ipl_body_style_id` on the `motor_body_style` table. All the data in the column will be lost.
  - You are about to drop the column `ipl_body_type_id` on the `motor_body_style` table. All the data in the column will be lost.
  - You are about to drop the column `active` on the `motor_body_type` table. All the data in the column will be lost.
  - You are about to drop the column `deleted` on the `motor_body_type` table. All the data in the column will be lost.
  - You are about to drop the column `ipl_body_type_id` on the `motor_body_type` table. All the data in the column will be lost.
  - You are about to drop the column `active` on the `motor_category_relation` table. All the data in the column will be lost.
  - You are about to drop the column `active` on the `motor_key_value_category` table. All the data in the column will be lost.
  - You are about to drop the column `deleted` on the `motor_key_value_category` table. All the data in the column will be lost.
  - You are about to drop the column `ipl_id_format` on the `motor_key_value_category` table. All the data in the column will be lost.
  - You are about to drop the column `active` on the `motor_key_value_store` table. All the data in the column will be lost.
  - You are about to drop the column `deleted` on the `motor_key_value_store` table. All the data in the column will be lost.
  - You are about to drop the column `ipl_id` on the `motor_key_value_store` table. All the data in the column will be lost.
  - You are about to drop the column `active` on the `motor_make` table. All the data in the column will be lost.
  - You are about to drop the column `deleted` on the `motor_make` table. All the data in the column will be lost.
  - You are about to drop the column `ipl_make_id` on the `motor_make` table. All the data in the column will be lost.
  - You are about to drop the column `active` on the `motor_model` table. All the data in the column will be lost.
  - You are about to drop the column `deleted` on the `motor_model` table. All the data in the column will be lost.
  - You are about to drop the column `ipl_make_id` on the `motor_model` table. All the data in the column will be lost.
  - You are about to drop the column `ipl_model_id` on the `motor_model` table. All the data in the column will be lost.
  - You are about to drop the column `ipl_motor_category_id` on the `motor_model` table. All the data in the column will be lost.
  - You are about to drop the column `active` on the `motor_rto` table. All the data in the column will be lost.
  - You are about to drop the column `deleted` on the `motor_rto` table. All the data in the column will be lost.
  - You are about to drop the column `district_id` on the `motor_rto` table. All the data in the column will be lost.
  - You are about to drop the column `ipl_city_id` on the `motor_rto` table. All the data in the column will be lost.
  - You are about to drop the column `ipl_district_id` on the `motor_rto` table. All the data in the column will be lost.
  - You are about to drop the column `ipl_rto_id` on the `motor_rto` table. All the data in the column will be lost.
  - You are about to drop the column `ipl_rto_region_id` on the `motor_rto` table. All the data in the column will be lost.
  - You are about to drop the column `ipl_rto_zone_id` on the `motor_rto` table. All the data in the column will be lost.
  - You are about to drop the column `ipl_state_id` on the `motor_rto` table. All the data in the column will be lost.
  - You are about to drop the column `state_id` on the `motor_rto` table. All the data in the column will be lost.
  - You are about to drop the column `active` on the `motor_variant` table. All the data in the column will be lost.
  - You are about to drop the column `deleted` on the `motor_variant` table. All the data in the column will be lost.
  - You are about to drop the column `ipl_body_type_id` on the `motor_variant` table. All the data in the column will be lost.
  - You are about to drop the column `ipl_fuel_type_id` on the `motor_variant` table. All the data in the column will be lost.
  - You are about to drop the column `ipl_model_id` on the `motor_variant` table. All the data in the column will be lost.
  - You are about to drop the column `ipl_motor_category_id` on the `motor_variant` table. All the data in the column will be lost.
  - You are about to drop the column `ipl_variant_id` on the `motor_variant` table. All the data in the column will be lost.
  - A unique constraint covering the columns `[name,is_deleted]` on the table `general_addon` will be added. If there are existing duplicate values, this will fail.
  - A unique constraint covering the columns `[entity_id,entity_type_id,address_id,is_deleted]` on the table `general_address_mapping` will be added. If there are existing duplicate values, this will fail.
  - A unique constraint covering the columns `[name,is_deleted]` on the table `general_bank` will be added. If there are existing duplicate values, this will fail.
  - A unique constraint covering the columns `[bank_id,name,code,is_deleted]` on the table `general_bank_branch` will be added. If there are existing duplicate values, this will fail.
  - A unique constraint covering the columns `[child_category_id,parent_category_id,is_deleted]` on the table `general_category_relation` will be added. If there are existing duplicate values, this will fail.
  - A unique constraint covering the columns `[district_id,name,is_deleted]` on the table `general_city` will be added. If there are existing duplicate values, this will fail.
  - A unique constraint covering the columns `[entity_type_id,entity_id,contact_type,value,is_deleted]` on the table `general_contact` will be added. If there are existing duplicate values, this will fail.
  - A unique constraint covering the columns `[entity_type_id,entity_id,contact_type,primary,is_deleted]` on the table `general_contact` will be added. If there are existing duplicate values, this will fail.
  - A unique constraint covering the columns `[name,code,is_deleted]` on the table `general_country` will be added. If there are existing duplicate values, this will fail.
  - A unique constraint covering the columns `[name,is_deleted]` on the table `general_coverage` will be added. If there are existing duplicate values, this will fail.
  - A unique constraint covering the columns `[name,is_deleted]` on the table `general_discount` will be added. If there are existing duplicate values, this will fail.
  - A unique constraint covering the columns `[state_id,name,is_deleted]` on the table `general_district` will be added. If there are existing duplicate values, this will fail.
  - A unique constraint covering the columns `[name,is_deleted]` on the table `general_entity_type` will be added. If there are existing duplicate values, this will fail.
  - A unique constraint covering the columns `[name,is_deleted]` on the table `general_financer_list` will be added. If there are existing duplicate values, this will fail.
  - A unique constraint covering the columns `[company_name,is_deleted]` on the table `general_insurer` will be added. If there are existing duplicate values, this will fail.
  - A unique constraint covering the columns `[category_name,is_deleted]` on the table `general_key_value_category` will be added. If there are existing duplicate values, this will fail.
  - A unique constraint covering the columns `[category_id,key_name,is_deleted]` on the table `general_key_value_store` will be added. If there are existing duplicate values, this will fail.
  - A unique constraint covering the columns `[pincode,city_id,is_deleted]` on the table `general_pincode` will be added. If there are existing duplicate values, this will fail.
  - A unique constraint covering the columns `[product_id,addon_id,is_deleted]` on the table `general_product_addon_map` will be added. If there are existing duplicate values, this will fail.
  - A unique constraint covering the columns `[product_id,coverage_id,is_deleted]` on the table `general_product_coverage_map` will be added. If there are existing duplicate values, this will fail.
  - A unique constraint covering the columns `[product_id,discount_id,is_deleted]` on the table `general_product_discount_map` will be added. If there are existing duplicate values, this will fail.
  - A unique constraint covering the columns `[country_id,name,is_deleted]` on the table `general_state` will be added. If there are existing duplicate values, this will fail.
  - A unique constraint covering the columns `[country_id,code,is_deleted]` on the table `general_state` will be added. If there are existing duplicate values, this will fail.
  - A unique constraint covering the columns `[name,motor_body_type_id,is_deleted]` on the table `motor_body_style` will be added. If there are existing duplicate values, this will fail.
  - A unique constraint covering the columns `[name,is_deleted]` on the table `motor_body_type` will be added. If there are existing duplicate values, this will fail.
  - A unique constraint covering the columns `[child_category_id,parent_category_id,is_deleted]` on the table `motor_category_relation` will be added. If there are existing duplicate values, this will fail.
  - A unique constraint covering the columns `[category_name,is_deleted]` on the table `motor_key_value_category` will be added. If there are existing duplicate values, this will fail.
  - A unique constraint covering the columns `[category_id,key_name,is_deleted]` on the table `motor_key_value_store` will be added. If there are existing duplicate values, this will fail.
  - A unique constraint covering the columns `[name,is_deleted]` on the table `motor_make` will be added. If there are existing duplicate values, this will fail.
  - A unique constraint covering the columns `[name,motor_make_id,is_deleted]` on the table `motor_model` will be added. If there are existing duplicate values, this will fail.
  - A unique constraint covering the columns `[name,is_deleted]` on the table `motor_rto` will be added. If there are existing duplicate values, this will fail.
  - A unique constraint covering the columns `[name,motor_model_id,is_deleted]` on the table `motor_variant` will be added. If there are existing duplicate values, this will fail.
  - Added the required column `pincode_id` to the `general_address` table without a default value. This is not possible if the table is not empty.
  - Made the column `code` on table `general_bank_branch` required. This step will fail if there are existing NULL values in that column.
  - Added the required column `updated_at` to the `general_category_relation` table without a default value. This is not possible if the table is not empty.
  - Added the required column `contact_type` to the `general_contact` table without a default value. This is not possible if the table is not empty.
  - Made the column `code` on table `general_country` required. This step will fail if there are existing NULL values in that column.
  - Added the required column `pincode` to the `general_pincode` table without a default value. This is not possible if the table is not empty.
  - Added the required column `updated_at` to the `general_product_addon_map` table without a default value. This is not possible if the table is not empty.
  - Added the required column `updated_at` to the `general_product_coverage_map` table without a default value. This is not possible if the table is not empty.
  - Added the required column `updated_at` to the `general_product_discount_map` table without a default value. This is not possible if the table is not empty.
  - Added the required column `updated_at` to the `motor_category_relation` table without a default value. This is not possible if the table is not empty.

*/
-- CreateEnum
CREATE TYPE "ContactType" AS ENUM ('email', 'phone', 'mobile', 'fax', 'whatsapp', 'website', 'other');

-- DropForeignKey
ALTER TABLE "public"."general_address" DROP CONSTRAINT "general_address_country_id_fkey";

-- DropForeignKey
ALTER TABLE "public"."general_address" DROP CONSTRAINT "general_address_district_id_fkey";

-- DropForeignKey
ALTER TABLE "public"."general_address" DROP CONSTRAINT "general_address_pin_code_id_fkey";

-- DropForeignKey
ALTER TABLE "public"."general_address" DROP CONSTRAINT "general_address_state_id_fkey";

-- DropForeignKey
ALTER TABLE "public"."general_contact" DROP CONSTRAINT "general_contact_contact_type_id_fkey";

-- DropForeignKey
ALTER TABLE "public"."general_pincode" DROP CONSTRAINT "general_pincode_country_id_fkey";

-- DropForeignKey
ALTER TABLE "public"."general_pincode" DROP CONSTRAINT "general_pincode_district_id_fkey";

-- DropForeignKey
ALTER TABLE "public"."general_pincode" DROP CONSTRAINT "general_pincode_state_id_fkey";

-- DropForeignKey
ALTER TABLE "public"."motor_model" DROP CONSTRAINT "motor_model_motor_category_id_fkey";

-- DropForeignKey
ALTER TABLE "public"."motor_rto" DROP CONSTRAINT "motor_rto_district_id_fkey";

-- DropForeignKey
ALTER TABLE "public"."motor_rto" DROP CONSTRAINT "motor_rto_state_id_fkey";

-- DropForeignKey
ALTER TABLE "public"."motor_variant" DROP CONSTRAINT "motor_variant_motor_category_id_fkey";

-- DropIndex
DROP INDEX "public"."general_addon_ipl_addon_id_idx";

-- DropIndex
DROP INDEX "public"."general_addon_ipl_addon_id_key";

-- DropIndex
DROP INDEX "public"."idx_geo_dept";

-- DropIndex
DROP INDEX "public"."idx_type_status";

-- DropIndex
DROP INDEX "public"."general_address_mapping_entity_id_entity_type_id_address_id_key";

-- DropIndex
DROP INDEX "public"."idx_entity_address";

-- DropIndex
DROP INDEX "public"."general_bank_ipl_bank_id_key";

-- DropIndex
DROP INDEX "public"."general_bank_name_key";

-- DropIndex
DROP INDEX "public"."general_bank_branch_bank_id_active_deleted_idx";

-- DropIndex
DROP INDEX "public"."general_bank_branch_bank_id_name_key";

-- DropIndex
DROP INDEX "public"."general_bank_branch_code_key";

-- DropIndex
DROP INDEX "public"."general_category_relation_child_category_id_parent_category_key";

-- DropIndex
DROP INDEX "public"."general_city_district_id_name_key";

-- DropIndex
DROP INDEX "public"."idx_contact_lookup";

-- DropIndex
DROP INDEX "public"."general_country_code_key";

-- DropIndex
DROP INDEX "public"."general_country_name_key";

-- DropIndex
DROP INDEX "public"."general_coverage_ipl_coverage_id_coverage_type_id_idx";

-- DropIndex
DROP INDEX "public"."general_coverage_ipl_coverage_id_key";

-- DropIndex
DROP INDEX "public"."general_discount_ipl_discount_id_idx";

-- DropIndex
DROP INDEX "public"."general_discount_ipl_discount_id_key";

-- DropIndex
DROP INDEX "public"."general_district_state_id_name_key";

-- DropIndex
DROP INDEX "public"."general_entity_type_name_key";

-- DropIndex
DROP INDEX "public"."general_financer_list_ipl_financer_id_key";

-- DropIndex
DROP INDEX "public"."idx_financer_list_is_active_deleted";

-- DropIndex
DROP INDEX "public"."general_insurer_ipl_insurer_id_key";

-- DropIndex
DROP INDEX "public"."idx_company_code";

-- DropIndex
DROP INDEX "public"."idx_company_type";

-- DropIndex
DROP INDEX "public"."idx_insurer_is_active_deleted";

-- DropIndex
DROP INDEX "public"."general_key_value_category_category_name_key";

-- DropIndex
DROP INDEX "public"."idx_gkvc_is_active_deleted";

-- DropIndex
DROP INDEX "public"."general_key_value_store_category_id_key_name_key";

-- DropIndex
DROP INDEX "public"."idx_general_kvs_hierarchy";

-- DropIndex
DROP INDEX "public"."idx_gkvs_is_active_deleted";

-- DropIndex
DROP INDEX "public"."idx_kvs_general_category_order";

-- DropIndex
DROP INDEX "public"."general_pincode_district_id_pin_code_idx";

-- DropIndex
DROP INDEX "public"."general_pincode_pin_code_city_id_key";

-- DropIndex
DROP INDEX "public"."general_pincode_state_id_pin_code_idx";

-- DropIndex
DROP INDEX "public"."general_product_addon_map_product_id_addon_id_key";

-- DropIndex
DROP INDEX "public"."general_product_coverage_map_product_id_coverage_id_key";

-- DropIndex
DROP INDEX "public"."general_product_discount_map_product_id_discount_id_key";

-- DropIndex
DROP INDEX "public"."general_state_country_id_code_key";

-- DropIndex
DROP INDEX "public"."general_state_country_id_name_key";

-- DropIndex
DROP INDEX "public"."idx_body_style_is_active_deleted";

-- DropIndex
DROP INDEX "public"."motor_body_style_ipl_body_style_id_key";

-- DropIndex
DROP INDEX "public"."motor_body_style_name_motor_body_type_id_key";

-- DropIndex
DROP INDEX "public"."idx_body_type_is_active_deleted";

-- DropIndex
DROP INDEX "public"."motor_body_type_ipl_body_type_id_key";

-- DropIndex
DROP INDEX "public"."motor_category_relation_child_category_id_parent_category_i_key";

-- DropIndex
DROP INDEX "public"."idx_kvc_is_active_deleted";

-- DropIndex
DROP INDEX "public"."motor_key_value_category_category_name_key";

-- DropIndex
DROP INDEX "public"."idx_motor_kvs_category_order";

-- DropIndex
DROP INDEX "public"."idx_motor_kvs_hierarchy";

-- DropIndex
DROP INDEX "public"."idx_motor_kvs_is_active_deleted";

-- DropIndex
DROP INDEX "public"."motor_key_value_store_category_id_key_name_key";

-- DropIndex
DROP INDEX "public"."idx_make_is_active_deleted";

-- DropIndex
DROP INDEX "public"."motor_make_ipl_make_id_key";

-- DropIndex
DROP INDEX "public"."idx_model_is_active_deleted";

-- DropIndex
DROP INDEX "public"."motor_model_ipl_model_id_key";

-- DropIndex
DROP INDEX "public"."motor_model_name_motor_make_id_key";

-- DropIndex
DROP INDEX "public"."idx_rto_is_active_deleted";

-- DropIndex
DROP INDEX "public"."motor_rto_ipl_rto_id_key";

-- DropIndex
DROP INDEX "public"."idx_variant_is_active_deleted";

-- DropIndex
DROP INDEX "public"."motor_variant_ipl_variant_id_key";

-- DropIndex
DROP INDEX "public"."motor_variant_name_motor_model_id_key";

-- AlterTable
ALTER TABLE "general_addon" DROP COLUMN "active",
DROP COLUMN "deleted",
DROP COLUMN "ipl_addon_id",
ADD COLUMN     "deleted_at" TIMESTAMP(3),
ADD COLUMN     "deleted_by" TEXT,
ADD COLUMN     "is_active" BOOLEAN NOT NULL DEFAULT true,
ADD COLUMN     "is_deleted" BOOLEAN NOT NULL DEFAULT false;

-- AlterTable
ALTER TABLE "general_address" DROP COLUMN "active",
DROP COLUMN "country_id",
DROP COLUMN "deleted",
DROP COLUMN "district_id",
DROP COLUMN "pin_code_id",
DROP COLUMN "state_id",
ADD COLUMN     "deleted_at" TIMESTAMP(3),
ADD COLUMN     "deleted_by" TEXT,
ADD COLUMN     "is_active" BOOLEAN NOT NULL DEFAULT true,
ADD COLUMN     "is_deleted" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "pincode_id" TEXT NOT NULL;

-- AlterTable
ALTER TABLE "general_address_mapping" DROP COLUMN "active",
DROP COLUMN "deleted",
ADD COLUMN     "deleted_at" TIMESTAMP(3),
ADD COLUMN     "deleted_by" TEXT,
ADD COLUMN     "is_active" BOOLEAN NOT NULL DEFAULT true,
ADD COLUMN     "is_deleted" BOOLEAN NOT NULL DEFAULT false;

-- AlterTable
ALTER TABLE "general_bank" DROP COLUMN "active",
DROP COLUMN "deleted",
DROP COLUMN "ipl_bank_id",
ADD COLUMN     "deleted_at" TIMESTAMP(3),
ADD COLUMN     "deleted_by" TEXT,
ADD COLUMN     "is_active" BOOLEAN NOT NULL DEFAULT true,
ADD COLUMN     "is_deleted" BOOLEAN NOT NULL DEFAULT false;

-- AlterTable
ALTER TABLE "general_bank_branch" DROP COLUMN "active",
DROP COLUMN "deleted",
DROP COLUMN "ipl_bank_branch_id",
DROP COLUMN "ipl_bank_id",
ADD COLUMN     "deleted_at" TIMESTAMP(3),
ADD COLUMN     "deleted_by" TEXT,
ADD COLUMN     "is_active" BOOLEAN NOT NULL DEFAULT true,
ADD COLUMN     "is_deleted" BOOLEAN NOT NULL DEFAULT false,
ALTER COLUMN "code" SET NOT NULL;

-- AlterTable
ALTER TABLE "general_category_relation" DROP COLUMN "active",
ADD COLUMN     "created_by" TEXT,
ADD COLUMN     "deleted_at" TIMESTAMP(3),
ADD COLUMN     "deleted_by" TEXT,
ADD COLUMN     "is_active" BOOLEAN NOT NULL DEFAULT true,
ADD COLUMN     "is_deleted" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "updated_at" TIMESTAMP(3) NOT NULL,
ADD COLUMN     "updated_by" TEXT;

-- AlterTable
ALTER TABLE "general_city" DROP COLUMN "active",
DROP COLUMN "deleted",
DROP COLUMN "ipl_city_id",
DROP COLUMN "ipl_district_id",
ADD COLUMN     "deleted_at" TIMESTAMP(3),
ADD COLUMN     "deleted_by" TEXT,
ADD COLUMN     "is_active" BOOLEAN NOT NULL DEFAULT true,
ADD COLUMN     "is_deleted" BOOLEAN NOT NULL DEFAULT false;

-- AlterTable
ALTER TABLE "general_contact" DROP COLUMN "active",
DROP COLUMN "contact_type_id",
DROP COLUMN "deleted",
ADD COLUMN     "contact_type" "ContactType" NOT NULL,
ADD COLUMN     "deleted_at" TIMESTAMP(3),
ADD COLUMN     "deleted_by" TEXT,
ADD COLUMN     "is_active" BOOLEAN NOT NULL DEFAULT true,
ADD COLUMN     "is_deleted" BOOLEAN NOT NULL DEFAULT false;

-- AlterTable
ALTER TABLE "general_country" DROP COLUMN "active",
DROP COLUMN "deleted",
DROP COLUMN "ipl_country_id",
ADD COLUMN     "deleted_at" TIMESTAMP(3),
ADD COLUMN     "deleted_by" TEXT,
ADD COLUMN     "is_active" BOOLEAN NOT NULL DEFAULT true,
ADD COLUMN     "is_deleted" BOOLEAN NOT NULL DEFAULT false,
ALTER COLUMN "code" SET NOT NULL;

-- AlterTable
ALTER TABLE "general_coverage" DROP COLUMN "active",
DROP COLUMN "deleted",
DROP COLUMN "ipl_coverage_id",
DROP COLUMN "ipl_coverage_type_id",
ADD COLUMN     "deleted_at" TIMESTAMP(3),
ADD COLUMN     "deleted_by" TEXT,
ADD COLUMN     "is_active" BOOLEAN NOT NULL DEFAULT true,
ADD COLUMN     "is_deleted" BOOLEAN NOT NULL DEFAULT false;

-- AlterTable
ALTER TABLE "general_discount" DROP COLUMN "active",
DROP COLUMN "deleted",
DROP COLUMN "ipl_discount_id",
ADD COLUMN     "deleted_at" TIMESTAMP(3),
ADD COLUMN     "deleted_by" TEXT,
ADD COLUMN     "is_active" BOOLEAN NOT NULL DEFAULT true,
ADD COLUMN     "is_deleted" BOOLEAN NOT NULL DEFAULT false;

-- AlterTable
ALTER TABLE "general_district" DROP COLUMN "active",
DROP COLUMN "deleted",
DROP COLUMN "ipl_district_id",
DROP COLUMN "ipl_state_id",
ADD COLUMN     "deleted_at" TIMESTAMP(3),
ADD COLUMN     "deleted_by" TEXT,
ADD COLUMN     "is_active" BOOLEAN NOT NULL DEFAULT true,
ADD COLUMN     "is_deleted" BOOLEAN NOT NULL DEFAULT false;

-- AlterTable
ALTER TABLE "general_entity_type" DROP COLUMN "active",
DROP COLUMN "deleted",
ADD COLUMN     "deleted_at" TIMESTAMP(3),
ADD COLUMN     "deleted_by" TEXT,
ADD COLUMN     "is_active" BOOLEAN NOT NULL DEFAULT true,
ADD COLUMN     "is_deleted" BOOLEAN NOT NULL DEFAULT false;

-- AlterTable
ALTER TABLE "general_financer_list" DROP COLUMN "active",
DROP COLUMN "deleted",
DROP COLUMN "ipl_financer_id",
ADD COLUMN     "deleted_at" TIMESTAMP(3),
ADD COLUMN     "deleted_by" TEXT,
ADD COLUMN     "is_active" BOOLEAN NOT NULL DEFAULT true,
ADD COLUMN     "is_deleted" BOOLEAN NOT NULL DEFAULT false,
ALTER COLUMN "name" SET DATA TYPE TEXT;

-- AlterTable
ALTER TABLE "general_insurer" DROP COLUMN "active",
DROP COLUMN "deleted",
DROP COLUMN "ipl_insurer_id",
DROP COLUMN "ipl_integrated",
ADD COLUMN     "deleted_at" TIMESTAMP(3),
ADD COLUMN     "deleted_by" TEXT,
ADD COLUMN     "is_active" BOOLEAN NOT NULL DEFAULT true,
ADD COLUMN     "is_deleted" BOOLEAN NOT NULL DEFAULT false,
ALTER COLUMN "company_name" SET DATA TYPE TEXT,
ALTER COLUMN "company_code" SET DATA TYPE TEXT,
ALTER COLUMN "company_type" DROP NOT NULL,
ALTER COLUMN "company_type" SET DATA TYPE TEXT;

-- AlterTable
ALTER TABLE "general_key_value_category" DROP COLUMN "active",
DROP COLUMN "deleted",
DROP COLUMN "ipl_id_format",
ADD COLUMN     "deleted_at" TIMESTAMP(3),
ADD COLUMN     "deleted_by" TEXT,
ADD COLUMN     "is_active" BOOLEAN NOT NULL DEFAULT true,
ADD COLUMN     "is_deleted" BOOLEAN NOT NULL DEFAULT false;

-- AlterTable
ALTER TABLE "general_key_value_store" DROP COLUMN "active",
DROP COLUMN "deleted",
DROP COLUMN "ipl_id",
ADD COLUMN     "deleted_at" TIMESTAMP(3),
ADD COLUMN     "deleted_by" TEXT,
ADD COLUMN     "is_active" BOOLEAN NOT NULL DEFAULT true,
ADD COLUMN     "is_deleted" BOOLEAN NOT NULL DEFAULT false;

-- AlterTable
ALTER TABLE "general_pincode" DROP COLUMN "active",
DROP COLUMN "country_id",
DROP COLUMN "deleted",
DROP COLUMN "district_id",
DROP COLUMN "ipl_city_id",
DROP COLUMN "ipl_country_id",
DROP COLUMN "ipl_district_id",
DROP COLUMN "ipl_state_id",
DROP COLUMN "pin_code",
DROP COLUMN "state_id",
ADD COLUMN     "deleted_at" TIMESTAMP(3),
ADD COLUMN     "deleted_by" TEXT,
ADD COLUMN     "is_active" BOOLEAN NOT NULL DEFAULT true,
ADD COLUMN     "is_deleted" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "pincode" TEXT NOT NULL;

-- AlterTable
ALTER TABLE "general_product_addon_map" DROP COLUMN "ipl_policy_type_id",
DROP COLUMN "ipl_product_id",
ADD COLUMN     "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
ADD COLUMN     "created_by" TEXT,
ADD COLUMN     "deleted_at" TIMESTAMP(3),
ADD COLUMN     "deleted_by" TEXT,
ADD COLUMN     "is_active" BOOLEAN NOT NULL DEFAULT true,
ADD COLUMN     "is_deleted" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "updated_at" TIMESTAMP(3) NOT NULL,
ADD COLUMN     "updated_by" TEXT;

-- AlterTable
ALTER TABLE "general_product_coverage_map" DROP COLUMN "ipl_policy_type_id",
DROP COLUMN "ipl_product_id",
ADD COLUMN     "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
ADD COLUMN     "created_by" TEXT,
ADD COLUMN     "deleted_at" TIMESTAMP(3),
ADD COLUMN     "deleted_by" TEXT,
ADD COLUMN     "is_active" BOOLEAN NOT NULL DEFAULT true,
ADD COLUMN     "is_deleted" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "updated_at" TIMESTAMP(3) NOT NULL,
ADD COLUMN     "updated_by" TEXT;

-- AlterTable
ALTER TABLE "general_product_discount_map" DROP COLUMN "ipl_policy_type_id",
DROP COLUMN "ipl_product_id",
ADD COLUMN     "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
ADD COLUMN     "created_by" TEXT,
ADD COLUMN     "deleted_at" TIMESTAMP(3),
ADD COLUMN     "deleted_by" TEXT,
ADD COLUMN     "is_active" BOOLEAN NOT NULL DEFAULT true,
ADD COLUMN     "is_deleted" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "updated_at" TIMESTAMP(3) NOT NULL,
ADD COLUMN     "updated_by" TEXT;

-- AlterTable
ALTER TABLE "general_state" DROP COLUMN "active",
DROP COLUMN "deleted",
DROP COLUMN "ipl_country_id",
DROP COLUMN "ipl_state_id",
ADD COLUMN     "deleted_at" TIMESTAMP(3),
ADD COLUMN     "deleted_by" TEXT,
ADD COLUMN     "is_active" BOOLEAN NOT NULL DEFAULT true,
ADD COLUMN     "is_deleted" BOOLEAN NOT NULL DEFAULT false;

-- AlterTable
ALTER TABLE "motor_body_style" DROP COLUMN "active",
DROP COLUMN "deleted",
DROP COLUMN "ipl_body_style_id",
DROP COLUMN "ipl_body_type_id",
ADD COLUMN     "deleted_at" TIMESTAMP(3),
ADD COLUMN     "deleted_by" TEXT,
ADD COLUMN     "is_active" BOOLEAN NOT NULL DEFAULT true,
ADD COLUMN     "is_deleted" BOOLEAN NOT NULL DEFAULT false;

-- AlterTable
ALTER TABLE "motor_body_type" DROP COLUMN "active",
DROP COLUMN "deleted",
DROP COLUMN "ipl_body_type_id",
ADD COLUMN     "deleted_at" TIMESTAMP(3),
ADD COLUMN     "deleted_by" TEXT,
ADD COLUMN     "is_active" BOOLEAN NOT NULL DEFAULT true,
ADD COLUMN     "is_deleted" BOOLEAN NOT NULL DEFAULT false;

-- AlterTable
ALTER TABLE "motor_category_relation" DROP COLUMN "active",
ADD COLUMN     "created_by" TEXT,
ADD COLUMN     "deleted_at" TIMESTAMP(3),
ADD COLUMN     "deleted_by" TEXT,
ADD COLUMN     "is_active" BOOLEAN NOT NULL DEFAULT true,
ADD COLUMN     "is_deleted" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "updated_at" TIMESTAMP(3) NOT NULL,
ADD COLUMN     "updated_by" TEXT;

-- AlterTable
ALTER TABLE "motor_key_value_category" DROP COLUMN "active",
DROP COLUMN "deleted",
DROP COLUMN "ipl_id_format",
ADD COLUMN     "deleted_at" TIMESTAMP(3),
ADD COLUMN     "deleted_by" TEXT,
ADD COLUMN     "is_active" BOOLEAN NOT NULL DEFAULT true,
ADD COLUMN     "is_deleted" BOOLEAN NOT NULL DEFAULT false;

-- AlterTable
ALTER TABLE "motor_key_value_store" DROP COLUMN "active",
DROP COLUMN "deleted",
DROP COLUMN "ipl_id",
ADD COLUMN     "deleted_at" TIMESTAMP(3),
ADD COLUMN     "deleted_by" TEXT,
ADD COLUMN     "is_active" BOOLEAN NOT NULL DEFAULT true,
ADD COLUMN     "is_deleted" BOOLEAN NOT NULL DEFAULT false;

-- AlterTable
ALTER TABLE "motor_make" DROP COLUMN "active",
DROP COLUMN "deleted",
DROP COLUMN "ipl_make_id",
ADD COLUMN     "deleted_at" TIMESTAMP(3),
ADD COLUMN     "deleted_by" TEXT,
ADD COLUMN     "is_active" BOOLEAN NOT NULL DEFAULT true,
ADD COLUMN     "is_deleted" BOOLEAN NOT NULL DEFAULT false;

-- AlterTable
ALTER TABLE "motor_model" DROP COLUMN "active",
DROP COLUMN "deleted",
DROP COLUMN "ipl_make_id",
DROP COLUMN "ipl_model_id",
DROP COLUMN "ipl_motor_category_id",
ADD COLUMN     "deleted_at" TIMESTAMP(3),
ADD COLUMN     "deleted_by" TEXT,
ADD COLUMN     "is_active" BOOLEAN NOT NULL DEFAULT true,
ADD COLUMN     "is_deleted" BOOLEAN NOT NULL DEFAULT false;

-- AlterTable
ALTER TABLE "motor_rto" DROP COLUMN "active",
DROP COLUMN "deleted",
DROP COLUMN "district_id",
DROP COLUMN "ipl_city_id",
DROP COLUMN "ipl_district_id",
DROP COLUMN "ipl_rto_id",
DROP COLUMN "ipl_rto_region_id",
DROP COLUMN "ipl_rto_zone_id",
DROP COLUMN "ipl_state_id",
DROP COLUMN "state_id",
ADD COLUMN     "deleted_at" TIMESTAMP(3),
ADD COLUMN     "deleted_by" TEXT,
ADD COLUMN     "is_active" BOOLEAN NOT NULL DEFAULT true,
ADD COLUMN     "is_deleted" BOOLEAN NOT NULL DEFAULT false;

-- AlterTable
ALTER TABLE "motor_variant" DROP COLUMN "active",
DROP COLUMN "deleted",
DROP COLUMN "ipl_body_type_id",
DROP COLUMN "ipl_fuel_type_id",
DROP COLUMN "ipl_model_id",
DROP COLUMN "ipl_motor_category_id",
DROP COLUMN "ipl_variant_id",
ADD COLUMN     "body_style_id" TEXT,
ADD COLUMN     "deleted_at" TIMESTAMP(3),
ADD COLUMN     "deleted_by" TEXT,
ADD COLUMN     "is_active" BOOLEAN NOT NULL DEFAULT true,
ADD COLUMN     "is_deleted" BOOLEAN NOT NULL DEFAULT false;

-- CreateIndex
CREATE INDEX "general_addon_is_active_idx" ON "general_addon"("is_active");

-- CreateIndex
CREATE INDEX "general_addon_is_deleted_idx" ON "general_addon"("is_deleted");

-- CreateIndex
CREATE UNIQUE INDEX "general_addon_name_is_deleted_key" ON "general_addon"("name", "is_deleted");

-- CreateIndex
CREATE INDEX "general_address_pincode_id_city_id_address_type_id_idx" ON "general_address"("pincode_id", "city_id", "address_type_id");

-- CreateIndex
CREATE INDEX "general_address_is_active_idx" ON "general_address"("is_active");

-- CreateIndex
CREATE INDEX "general_address_is_deleted_idx" ON "general_address"("is_deleted");

-- CreateIndex
CREATE INDEX "general_address_mapping_entity_id_entity_type_id_idx" ON "general_address_mapping"("entity_id", "entity_type_id");

-- CreateIndex
CREATE INDEX "general_address_mapping_is_active_idx" ON "general_address_mapping"("is_active");

-- CreateIndex
CREATE INDEX "general_address_mapping_is_deleted_idx" ON "general_address_mapping"("is_deleted");

-- CreateIndex
CREATE UNIQUE INDEX "general_address_mapping_entity_id_entity_type_id_address_id_key" ON "general_address_mapping"("entity_id", "entity_type_id", "address_id", "is_deleted");

-- CreateIndex
CREATE INDEX "general_bank_is_active_idx" ON "general_bank"("is_active");

-- CreateIndex
CREATE INDEX "general_bank_is_deleted_idx" ON "general_bank"("is_deleted");

-- CreateIndex
CREATE UNIQUE INDEX "general_bank_name_is_deleted_key" ON "general_bank"("name", "is_deleted");

-- CreateIndex
CREATE INDEX "general_bank_branch_is_active_idx" ON "general_bank_branch"("is_active");

-- CreateIndex
CREATE INDEX "general_bank_branch_is_deleted_idx" ON "general_bank_branch"("is_deleted");

-- CreateIndex
CREATE UNIQUE INDEX "general_bank_branch_bank_id_name_code_is_deleted_key" ON "general_bank_branch"("bank_id", "name", "code", "is_deleted");

-- CreateIndex
CREATE INDEX "general_category_relation_is_active_idx" ON "general_category_relation"("is_active");

-- CreateIndex
CREATE INDEX "general_category_relation_is_deleted_idx" ON "general_category_relation"("is_deleted");

-- CreateIndex
CREATE UNIQUE INDEX "general_category_relation_child_category_id_parent_category_key" ON "general_category_relation"("child_category_id", "parent_category_id", "is_deleted");

-- CreateIndex
CREATE INDEX "general_city_is_active_idx" ON "general_city"("is_active");

-- CreateIndex
CREATE INDEX "general_city_is_deleted_idx" ON "general_city"("is_deleted");

-- CreateIndex
CREATE UNIQUE INDEX "general_city_district_id_name_is_deleted_key" ON "general_city"("district_id", "name", "is_deleted");

-- CreateIndex
CREATE INDEX "general_contact_is_active_idx" ON "general_contact"("is_active");

-- CreateIndex
CREATE INDEX "general_contact_is_deleted_idx" ON "general_contact"("is_deleted");

-- CreateIndex
CREATE UNIQUE INDEX "general_contact_entity_type_id_entity_id_contact_type_value_key" ON "general_contact"("entity_type_id", "entity_id", "contact_type", "value", "is_deleted");

-- CreateIndex
CREATE UNIQUE INDEX "general_contact_entity_type_id_entity_id_contact_type_prima_key" ON "general_contact"("entity_type_id", "entity_id", "contact_type", "primary", "is_deleted");

-- CreateIndex
CREATE INDEX "general_country_is_active_idx" ON "general_country"("is_active");

-- CreateIndex
CREATE INDEX "general_country_is_deleted_idx" ON "general_country"("is_deleted");

-- CreateIndex
CREATE UNIQUE INDEX "general_country_name_code_is_deleted_key" ON "general_country"("name", "code", "is_deleted");

-- CreateIndex
CREATE INDEX "general_coverage_coverage_type_id_idx" ON "general_coverage"("coverage_type_id");

-- CreateIndex
CREATE INDEX "general_coverage_is_active_idx" ON "general_coverage"("is_active");

-- CreateIndex
CREATE INDEX "general_coverage_is_deleted_idx" ON "general_coverage"("is_deleted");

-- CreateIndex
CREATE UNIQUE INDEX "general_coverage_name_is_deleted_key" ON "general_coverage"("name", "is_deleted");

-- CreateIndex
CREATE INDEX "general_discount_is_active_idx" ON "general_discount"("is_active");

-- CreateIndex
CREATE INDEX "general_discount_is_deleted_idx" ON "general_discount"("is_deleted");

-- CreateIndex
CREATE UNIQUE INDEX "general_discount_name_is_deleted_key" ON "general_discount"("name", "is_deleted");

-- CreateIndex
CREATE INDEX "general_district_is_active_idx" ON "general_district"("is_active");

-- CreateIndex
CREATE INDEX "general_district_is_deleted_idx" ON "general_district"("is_deleted");

-- CreateIndex
CREATE UNIQUE INDEX "general_district_state_id_name_is_deleted_key" ON "general_district"("state_id", "name", "is_deleted");

-- CreateIndex
CREATE INDEX "general_entity_type_is_active_idx" ON "general_entity_type"("is_active");

-- CreateIndex
CREATE INDEX "general_entity_type_is_deleted_idx" ON "general_entity_type"("is_deleted");

-- CreateIndex
CREATE UNIQUE INDEX "general_entity_type_name_is_deleted_key" ON "general_entity_type"("name", "is_deleted");

-- CreateIndex
CREATE INDEX "general_financer_list_is_active_idx" ON "general_financer_list"("is_active");

-- CreateIndex
CREATE INDEX "general_financer_list_is_deleted_idx" ON "general_financer_list"("is_deleted");

-- CreateIndex
CREATE INDEX "general_financer_list_sort_order_idx" ON "general_financer_list"("sort_order");

-- CreateIndex
CREATE UNIQUE INDEX "general_financer_list_name_is_deleted_key" ON "general_financer_list"("name", "is_deleted");

-- CreateIndex
CREATE INDEX "general_insurer_is_active_idx" ON "general_insurer"("is_active");

-- CreateIndex
CREATE INDEX "general_insurer_is_deleted_idx" ON "general_insurer"("is_deleted");

-- CreateIndex
CREATE INDEX "general_insurer_sort_order_idx" ON "general_insurer"("sort_order");

-- CreateIndex
CREATE UNIQUE INDEX "general_insurer_company_name_is_deleted_key" ON "general_insurer"("company_name", "is_deleted");

-- CreateIndex
CREATE INDEX "general_key_value_category_is_active_idx" ON "general_key_value_category"("is_active");

-- CreateIndex
CREATE INDEX "general_key_value_category_is_deleted_idx" ON "general_key_value_category"("is_deleted");

-- CreateIndex
CREATE UNIQUE INDEX "general_key_value_category_category_name_is_deleted_key" ON "general_key_value_category"("category_name", "is_deleted");

-- CreateIndex
CREATE INDEX "general_key_value_store_category_id_parent_key_id_idx" ON "general_key_value_store"("category_id", "parent_key_id");

-- CreateIndex
CREATE INDEX "general_key_value_store_category_id_idx" ON "general_key_value_store"("category_id");

-- CreateIndex
CREATE INDEX "general_key_value_store_is_active_idx" ON "general_key_value_store"("is_active");

-- CreateIndex
CREATE INDEX "general_key_value_store_is_deleted_idx" ON "general_key_value_store"("is_deleted");

-- CreateIndex
CREATE INDEX "general_key_value_store_sort_order_idx" ON "general_key_value_store"("sort_order");

-- CreateIndex
CREATE UNIQUE INDEX "general_key_value_store_category_id_key_name_is_deleted_key" ON "general_key_value_store"("category_id", "key_name", "is_deleted");

-- CreateIndex
CREATE INDEX "general_pincode_city_id_idx" ON "general_pincode"("city_id");

-- CreateIndex
CREATE INDEX "general_pincode_is_active_idx" ON "general_pincode"("is_active");

-- CreateIndex
CREATE INDEX "general_pincode_is_deleted_idx" ON "general_pincode"("is_deleted");

-- CreateIndex
CREATE UNIQUE INDEX "general_pincode_pincode_city_id_is_deleted_key" ON "general_pincode"("pincode", "city_id", "is_deleted");

-- CreateIndex
CREATE INDEX "general_product_addon_map_is_active_idx" ON "general_product_addon_map"("is_active");

-- CreateIndex
CREATE INDEX "general_product_addon_map_is_deleted_idx" ON "general_product_addon_map"("is_deleted");

-- CreateIndex
CREATE UNIQUE INDEX "general_product_addon_map_product_id_addon_id_is_deleted_key" ON "general_product_addon_map"("product_id", "addon_id", "is_deleted");

-- CreateIndex
CREATE INDEX "general_product_coverage_map_is_active_idx" ON "general_product_coverage_map"("is_active");

-- CreateIndex
CREATE INDEX "general_product_coverage_map_is_deleted_idx" ON "general_product_coverage_map"("is_deleted");

-- CreateIndex
CREATE UNIQUE INDEX "general_product_coverage_map_product_id_coverage_id_is_dele_key" ON "general_product_coverage_map"("product_id", "coverage_id", "is_deleted");

-- CreateIndex
CREATE INDEX "general_product_discount_map_is_active_idx" ON "general_product_discount_map"("is_active");

-- CreateIndex
CREATE INDEX "general_product_discount_map_is_deleted_idx" ON "general_product_discount_map"("is_deleted");

-- CreateIndex
CREATE UNIQUE INDEX "general_product_discount_map_product_id_discount_id_is_dele_key" ON "general_product_discount_map"("product_id", "discount_id", "is_deleted");

-- CreateIndex
CREATE INDEX "general_state_is_active_idx" ON "general_state"("is_active");

-- CreateIndex
CREATE INDEX "general_state_is_deleted_idx" ON "general_state"("is_deleted");

-- CreateIndex
CREATE UNIQUE INDEX "general_state_country_id_name_is_deleted_key" ON "general_state"("country_id", "name", "is_deleted");

-- CreateIndex
CREATE UNIQUE INDEX "general_state_country_id_code_is_deleted_key" ON "general_state"("country_id", "code", "is_deleted");

-- CreateIndex
CREATE INDEX "motor_body_style_is_active_idx" ON "motor_body_style"("is_active");

-- CreateIndex
CREATE INDEX "motor_body_style_is_deleted_idx" ON "motor_body_style"("is_deleted");

-- CreateIndex
CREATE UNIQUE INDEX "motor_body_style_name_motor_body_type_id_is_deleted_key" ON "motor_body_style"("name", "motor_body_type_id", "is_deleted");

-- CreateIndex
CREATE INDEX "motor_body_type_is_active_idx" ON "motor_body_type"("is_active");

-- CreateIndex
CREATE INDEX "motor_body_type_is_deleted_idx" ON "motor_body_type"("is_deleted");

-- CreateIndex
CREATE UNIQUE INDEX "motor_body_type_name_is_deleted_key" ON "motor_body_type"("name", "is_deleted");

-- CreateIndex
CREATE INDEX "motor_category_relation_is_active_idx" ON "motor_category_relation"("is_active");

-- CreateIndex
CREATE INDEX "motor_category_relation_is_deleted_idx" ON "motor_category_relation"("is_deleted");

-- CreateIndex
CREATE UNIQUE INDEX "motor_category_relation_child_category_id_parent_category_i_key" ON "motor_category_relation"("child_category_id", "parent_category_id", "is_deleted");

-- CreateIndex
CREATE INDEX "motor_key_value_category_is_active_idx" ON "motor_key_value_category"("is_active");

-- CreateIndex
CREATE INDEX "motor_key_value_category_is_deleted_idx" ON "motor_key_value_category"("is_deleted");

-- CreateIndex
CREATE UNIQUE INDEX "motor_key_value_category_category_name_is_deleted_key" ON "motor_key_value_category"("category_name", "is_deleted");

-- CreateIndex
CREATE INDEX "motor_key_value_store_category_id_parent_key_id_idx" ON "motor_key_value_store"("category_id", "parent_key_id");

-- CreateIndex
CREATE INDEX "motor_key_value_store_category_id_idx" ON "motor_key_value_store"("category_id");

-- CreateIndex
CREATE INDEX "motor_key_value_store_is_active_idx" ON "motor_key_value_store"("is_active");

-- CreateIndex
CREATE INDEX "motor_key_value_store_is_deleted_idx" ON "motor_key_value_store"("is_deleted");

-- CreateIndex
CREATE INDEX "motor_key_value_store_sort_order_idx" ON "motor_key_value_store"("sort_order");

-- CreateIndex
CREATE UNIQUE INDEX "motor_key_value_store_category_id_key_name_is_deleted_key" ON "motor_key_value_store"("category_id", "key_name", "is_deleted");

-- CreateIndex
CREATE INDEX "motor_make_is_active_idx" ON "motor_make"("is_active");

-- CreateIndex
CREATE INDEX "motor_make_is_deleted_idx" ON "motor_make"("is_deleted");

-- CreateIndex
CREATE UNIQUE INDEX "motor_make_name_is_deleted_key" ON "motor_make"("name", "is_deleted");

-- CreateIndex
CREATE INDEX "motor_model_motor_category_id_idx" ON "motor_model"("motor_category_id");

-- CreateIndex
CREATE INDEX "motor_model_motor_make_id_idx" ON "motor_model"("motor_make_id");

-- CreateIndex
CREATE INDEX "motor_model_is_active_idx" ON "motor_model"("is_active");

-- CreateIndex
CREATE INDEX "motor_model_is_deleted_idx" ON "motor_model"("is_deleted");

-- CreateIndex
CREATE UNIQUE INDEX "motor_model_name_motor_make_id_is_deleted_key" ON "motor_model"("name", "motor_make_id", "is_deleted");

-- CreateIndex
CREATE INDEX "motor_rto_city_id_idx" ON "motor_rto"("city_id");

-- CreateIndex
CREATE INDEX "motor_rto_rto_region_idx" ON "motor_rto"("rto_region");

-- CreateIndex
CREATE INDEX "motor_rto_rto_zone_idx" ON "motor_rto"("rto_zone");

-- CreateIndex
CREATE INDEX "motor_rto_is_active_idx" ON "motor_rto"("is_active");

-- CreateIndex
CREATE INDEX "motor_rto_is_deleted_idx" ON "motor_rto"("is_deleted");

-- CreateIndex
CREATE UNIQUE INDEX "motor_rto_name_is_deleted_key" ON "motor_rto"("name", "is_deleted");

-- CreateIndex
CREATE INDEX "motor_variant_motor_category_id_idx" ON "motor_variant"("motor_category_id");

-- CreateIndex
CREATE INDEX "motor_variant_normalized_mmv_idx" ON "motor_variant"("normalized_mmv");

-- CreateIndex
CREATE INDEX "motor_variant_motor_model_id_idx" ON "motor_variant"("motor_model_id");

-- CreateIndex
CREATE INDEX "motor_variant_body_type_id_idx" ON "motor_variant"("body_type_id");

-- CreateIndex
CREATE INDEX "motor_variant_body_style_id_idx" ON "motor_variant"("body_style_id");

-- CreateIndex
CREATE INDEX "motor_variant_is_active_idx" ON "motor_variant"("is_active");

-- CreateIndex
CREATE INDEX "motor_variant_is_deleted_idx" ON "motor_variant"("is_deleted");

-- CreateIndex
CREATE UNIQUE INDEX "motor_variant_name_motor_model_id_is_deleted_key" ON "motor_variant"("name", "motor_model_id", "is_deleted");

-- AddForeignKey
ALTER TABLE "general_address" ADD CONSTRAINT "general_address_pincode_id_fkey" FOREIGN KEY ("pincode_id") REFERENCES "general_pincode"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "motor_model" ADD CONSTRAINT "motor_model_motor_category_id_fkey" FOREIGN KEY ("motor_category_id") REFERENCES "motor_key_value_store"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "motor_variant" ADD CONSTRAINT "motor_variant_motor_category_id_fkey" FOREIGN KEY ("motor_category_id") REFERENCES "motor_key_value_store"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "motor_variant" ADD CONSTRAINT "motor_variant_fuel_type_id_fkey" FOREIGN KEY ("fuel_type_id") REFERENCES "motor_key_value_store"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "motor_variant" ADD CONSTRAINT "motor_variant_body_type_id_fkey" FOREIGN KEY ("body_type_id") REFERENCES "motor_body_type"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "motor_variant" ADD CONSTRAINT "motor_variant_body_style_id_fkey" FOREIGN KEY ("body_style_id") REFERENCES "motor_body_style"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- RenameIndex
ALTER INDEX "idx_company_name" RENAME TO "general_insurer_company_name_idx";
