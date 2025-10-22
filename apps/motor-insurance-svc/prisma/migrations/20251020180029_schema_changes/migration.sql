/*
  Warnings:

  - You are about to drop the column `active` on the `insurer_addon` table. All the data in the column will be lost.
  - You are about to drop the column `deleted` on the `insurer_addon` table. All the data in the column will be lost.
  - You are about to drop the column `ins_addon_id` on the `insurer_addon` table. All the data in the column will be lost.
  - You are about to drop the column `ipl_addon_id` on the `insurer_addon` table. All the data in the column will be lost.
  - You are about to drop the column `ipl_insurer_id` on the `insurer_addon` table. All the data in the column will be lost.
  - You are about to drop the column `insurer_addon_id` on the `insurer_addon_map` table. All the data in the column will be lost.
  - You are about to drop the column `internal_policy_type_id` on the `insurer_addon_map` table. All the data in the column will be lost.
  - You are about to drop the column `internal_product_id` on the `insurer_addon_map` table. All the data in the column will be lost.
  - You are about to drop the column `ipl_policy_type_id` on the `insurer_addon_map` table. All the data in the column will be lost.
  - You are about to drop the column `ipl_product_id` on the `insurer_addon_map` table. All the data in the column will be lost.
  - You are about to drop the column `active` on the `insurer_bank` table. All the data in the column will be lost.
  - You are about to drop the column `createdAt` on the `insurer_bank` table. All the data in the column will be lost.
  - You are about to drop the column `createdBy` on the `insurer_bank` table. All the data in the column will be lost.
  - You are about to drop the column `deleted` on the `insurer_bank` table. All the data in the column will be lost.
  - You are about to drop the column `insurer_bank_id` on the `insurer_bank` table. All the data in the column will be lost.
  - You are about to drop the column `ipl_bank_id` on the `insurer_bank` table. All the data in the column will be lost.
  - You are about to drop the column `ipl_insurer_id` on the `insurer_bank` table. All the data in the column will be lost.
  - You are about to drop the column `updatedAt` on the `insurer_bank` table. All the data in the column will be lost.
  - You are about to drop the column `updatedBy` on the `insurer_bank` table. All the data in the column will be lost.
  - You are about to drop the column `active` on the `insurer_bank_branch` table. All the data in the column will be lost.
  - You are about to drop the column `bank_id` on the `insurer_bank_branch` table. All the data in the column will be lost.
  - You are about to drop the column `createdAt` on the `insurer_bank_branch` table. All the data in the column will be lost.
  - You are about to drop the column `createdBy` on the `insurer_bank_branch` table. All the data in the column will be lost.
  - You are about to drop the column `deleted` on the `insurer_bank_branch` table. All the data in the column will be lost.
  - You are about to drop the column `insurer_bank_id` on the `insurer_bank_branch` table. All the data in the column will be lost.
  - You are about to drop the column `insurer_branch_id` on the `insurer_bank_branch` table. All the data in the column will be lost.
  - You are about to drop the column `ipl_bank_branch_id` on the `insurer_bank_branch` table. All the data in the column will be lost.
  - You are about to drop the column `ipl_insurer_id` on the `insurer_bank_branch` table. All the data in the column will be lost.
  - You are about to drop the column `updatedAt` on the `insurer_bank_branch` table. All the data in the column will be lost.
  - You are about to drop the column `updatedBy` on the `insurer_bank_branch` table. All the data in the column will be lost.
  - You are about to drop the column `active` on the `insurer_body_style` table. All the data in the column will be lost.
  - You are about to drop the column `body_type_id` on the `insurer_body_style` table. All the data in the column will be lost.
  - You are about to drop the column `deleted` on the `insurer_body_style` table. All the data in the column will be lost.
  - You are about to drop the column `insurer_body_style_id` on the `insurer_body_style` table. All the data in the column will be lost.
  - You are about to drop the column `insurer_body_type_id` on the `insurer_body_style` table. All the data in the column will be lost.
  - You are about to drop the column `ipl_body_style_id` on the `insurer_body_style` table. All the data in the column will be lost.
  - You are about to drop the column `ipl_insurer_id` on the `insurer_body_style` table. All the data in the column will be lost.
  - You are about to drop the column `active` on the `insurer_body_type` table. All the data in the column will be lost.
  - You are about to drop the column `deleted` on the `insurer_body_type` table. All the data in the column will be lost.
  - You are about to drop the column `insurer_body_type_id` on the `insurer_body_type` table. All the data in the column will be lost.
  - You are about to drop the column `ipl_body_type_id` on the `insurer_body_type` table. All the data in the column will be lost.
  - You are about to drop the column `ipl_insurer_id` on the `insurer_body_type` table. All the data in the column will be lost.
  - You are about to drop the column `active` on the `insurer_city` table. All the data in the column will be lost.
  - You are about to drop the column `deleted` on the `insurer_city` table. All the data in the column will be lost.
  - You are about to drop the column `district_id` on the `insurer_city` table. All the data in the column will be lost.
  - You are about to drop the column `insurer_city_id` on the `insurer_city` table. All the data in the column will be lost.
  - You are about to drop the column `insurer_district_id` on the `insurer_city` table. All the data in the column will be lost.
  - You are about to drop the column `ipl_city_id` on the `insurer_city` table. All the data in the column will be lost.
  - You are about to drop the column `ipl_insurer_id` on the `insurer_city` table. All the data in the column will be lost.
  - You are about to drop the column `active` on the `insurer_country` table. All the data in the column will be lost.
  - You are about to drop the column `deleted` on the `insurer_country` table. All the data in the column will be lost.
  - You are about to drop the column `insurer_country_id` on the `insurer_country` table. All the data in the column will be lost.
  - You are about to drop the column `ipl_country_id` on the `insurer_country` table. All the data in the column will be lost.
  - You are about to drop the column `ipl_insurer_id` on the `insurer_country` table. All the data in the column will be lost.
  - You are about to drop the column `active` on the `insurer_coverage` table. All the data in the column will be lost.
  - You are about to drop the column `coverage_type_id` on the `insurer_coverage` table. All the data in the column will be lost.
  - You are about to drop the column `deleted` on the `insurer_coverage` table. All the data in the column will be lost.
  - You are about to drop the column `ins_coverage_id` on the `insurer_coverage` table. All the data in the column will be lost.
  - You are about to drop the column `ipl_coverage_id` on the `insurer_coverage` table. All the data in the column will be lost.
  - You are about to drop the column `ipl_coverage_type_id` on the `insurer_coverage` table. All the data in the column will be lost.
  - You are about to drop the column `ipl_insurer_id` on the `insurer_coverage` table. All the data in the column will be lost.
  - You are about to drop the column `insurer_coverage_id` on the `insurer_coverage_map` table. All the data in the column will be lost.
  - You are about to drop the column `internal_policy_type_id` on the `insurer_coverage_map` table. All the data in the column will be lost.
  - You are about to drop the column `internal_product_id` on the `insurer_coverage_map` table. All the data in the column will be lost.
  - You are about to drop the column `ipl_policy_type_id` on the `insurer_coverage_map` table. All the data in the column will be lost.
  - You are about to drop the column `ipl_product_id` on the `insurer_coverage_map` table. All the data in the column will be lost.
  - You are about to drop the column `active` on the `insurer_discount` table. All the data in the column will be lost.
  - You are about to drop the column `deleted` on the `insurer_discount` table. All the data in the column will be lost.
  - You are about to drop the column `ins_discount_id` on the `insurer_discount` table. All the data in the column will be lost.
  - You are about to drop the column `ipl_discount_id` on the `insurer_discount` table. All the data in the column will be lost.
  - You are about to drop the column `ipl_insurer_id` on the `insurer_discount` table. All the data in the column will be lost.
  - You are about to drop the column `internal_policy_type_id` on the `insurer_discount_map` table. All the data in the column will be lost.
  - You are about to drop the column `internal_product_id` on the `insurer_discount_map` table. All the data in the column will be lost.
  - You are about to drop the column `ipl_policy_type_id` on the `insurer_discount_map` table. All the data in the column will be lost.
  - You are about to drop the column `ipl_product_id` on the `insurer_discount_map` table. All the data in the column will be lost.
  - You are about to drop the column `active` on the `insurer_district` table. All the data in the column will be lost.
  - You are about to drop the column `deleted` on the `insurer_district` table. All the data in the column will be lost.
  - You are about to drop the column `insurer_district_id` on the `insurer_district` table. All the data in the column will be lost.
  - You are about to drop the column `insurer_state_id` on the `insurer_district` table. All the data in the column will be lost.
  - You are about to drop the column `ipl_district_id` on the `insurer_district` table. All the data in the column will be lost.
  - You are about to drop the column `ipl_insurer_id` on the `insurer_district` table. All the data in the column will be lost.
  - You are about to drop the column `state_id` on the `insurer_district` table. All the data in the column will be lost.
  - You are about to drop the column `active` on the `insurer_financer` table. All the data in the column will be lost.
  - You are about to drop the column `createdAt` on the `insurer_financer` table. All the data in the column will be lost.
  - You are about to drop the column `createdBy` on the `insurer_financer` table. All the data in the column will be lost.
  - You are about to drop the column `deleted` on the `insurer_financer` table. All the data in the column will be lost.
  - You are about to drop the column `insurer_financer_id` on the `insurer_financer` table. All the data in the column will be lost.
  - You are about to drop the column `ipl_financer_id` on the `insurer_financer` table. All the data in the column will be lost.
  - You are about to drop the column `ipl_insurer_id` on the `insurer_financer` table. All the data in the column will be lost.
  - You are about to drop the column `updatedAt` on the `insurer_financer` table. All the data in the column will be lost.
  - You are about to drop the column `updatedBy` on the `insurer_financer` table. All the data in the column will be lost.
  - You are about to drop the column `active` on the `insurer_key_value_category` table. All the data in the column will be lost.
  - You are about to drop the column `deleted` on the `insurer_key_value_category` table. All the data in the column will be lost.
  - You are about to drop the column `ipl_id_format` on the `insurer_key_value_category` table. All the data in the column will be lost.
  - You are about to drop the column `ipl_insurer_id` on the `insurer_key_value_category` table. All the data in the column will be lost.
  - You are about to drop the column `active` on the `insurer_key_value_store` table. All the data in the column will be lost.
  - You are about to drop the column `deleted` on the `insurer_key_value_store` table. All the data in the column will be lost.
  - You are about to drop the column `insurer_value_id` on the `insurer_key_value_store` table. All the data in the column will be lost.
  - You are about to drop the column `ipl_id` on the `insurer_key_value_store` table. All the data in the column will be lost.
  - You are about to drop the column `ipl_insurer_id` on the `insurer_key_value_store` table. All the data in the column will be lost.
  - You are about to drop the column `sort_order` on the `insurer_key_value_store` table. All the data in the column will be lost.
  - You are about to drop the column `active` on the `insurer_make` table. All the data in the column will be lost.
  - You are about to drop the column `deleted` on the `insurer_make` table. All the data in the column will be lost.
  - You are about to drop the column `insurer_make_id` on the `insurer_make` table. All the data in the column will be lost.
  - You are about to drop the column `ipl_insurer_id` on the `insurer_make` table. All the data in the column will be lost.
  - You are about to drop the column `ipl_make_id` on the `insurer_make` table. All the data in the column will be lost.
  - You are about to drop the column `active` on the `insurer_model` table. All the data in the column will be lost.
  - You are about to drop the column `deleted` on the `insurer_model` table. All the data in the column will be lost.
  - You are about to drop the column `insurer_make_id` on the `insurer_model` table. All the data in the column will be lost.
  - You are about to drop the column `insurer_model_id` on the `insurer_model` table. All the data in the column will be lost.
  - You are about to drop the column `ipl_insurer_id` on the `insurer_model` table. All the data in the column will be lost.
  - You are about to drop the column `ipl_model_id` on the `insurer_model` table. All the data in the column will be lost.
  - You are about to drop the column `make_id` on the `insurer_model` table. All the data in the column will be lost.
  - You are about to drop the column `active` on the `insurer_pincode` table. All the data in the column will be lost.
  - You are about to drop the column `city_id` on the `insurer_pincode` table. All the data in the column will be lost.
  - You are about to drop the column `country_id` on the `insurer_pincode` table. All the data in the column will be lost.
  - You are about to drop the column `deleted` on the `insurer_pincode` table. All the data in the column will be lost.
  - You are about to drop the column `district_id` on the `insurer_pincode` table. All the data in the column will be lost.
  - You are about to drop the column `insurer_city_id` on the `insurer_pincode` table. All the data in the column will be lost.
  - You are about to drop the column `insurer_country_id` on the `insurer_pincode` table. All the data in the column will be lost.
  - You are about to drop the column `insurer_district_id` on the `insurer_pincode` table. All the data in the column will be lost.
  - You are about to drop the column `insurer_state_id` on the `insurer_pincode` table. All the data in the column will be lost.
  - You are about to drop the column `ipl_insurer_id` on the `insurer_pincode` table. All the data in the column will be lost.
  - You are about to drop the column `ipl_pincode_id` on the `insurer_pincode` table. All the data in the column will be lost.
  - You are about to drop the column `state_id` on the `insurer_pincode` table. All the data in the column will be lost.
  - You are about to drop the column `active` on the `insurer_previous_insurer` table. All the data in the column will be lost.
  - You are about to drop the column `deleted` on the `insurer_previous_insurer` table. All the data in the column will be lost.
  - You are about to drop the column `ipl_business_type_id` on the `insurer_previous_insurer` table. All the data in the column will be lost.
  - You are about to drop the column `ipl_insurer_id` on the `insurer_previous_insurer` table. All the data in the column will be lost.
  - You are about to drop the column `ipl_prev_ins_id` on the `insurer_previous_insurer` table. All the data in the column will be lost.
  - You are about to drop the column `prev_ins_Id` on the `insurer_previous_insurer` table. All the data in the column will be lost.
  - You are about to drop the column `active` on the `insurer_rto` table. All the data in the column will be lost.
  - You are about to drop the column `city_id` on the `insurer_rto` table. All the data in the column will be lost.
  - You are about to drop the column `deleted` on the `insurer_rto` table. All the data in the column will be lost.
  - You are about to drop the column `district_id` on the `insurer_rto` table. All the data in the column will be lost.
  - You are about to drop the column `insurerRtoId` on the `insurer_rto` table. All the data in the column will be lost.
  - You are about to drop the column `insurer_city_id` on the `insurer_rto` table. All the data in the column will be lost.
  - You are about to drop the column `insurer_district_id` on the `insurer_rto` table. All the data in the column will be lost.
  - You are about to drop the column `insurer_rto_region_id` on the `insurer_rto` table. All the data in the column will be lost.
  - You are about to drop the column `insurer_rto_zone_id` on the `insurer_rto` table. All the data in the column will be lost.
  - You are about to drop the column `insurer_state_id` on the `insurer_rto` table. All the data in the column will be lost.
  - You are about to drop the column `iplRtoId` on the `insurer_rto` table. All the data in the column will be lost.
  - You are about to drop the column `ipl_insurer_id` on the `insurer_rto` table. All the data in the column will be lost.
  - You are about to drop the column `rtoCode` on the `insurer_rto` table. All the data in the column will be lost.
  - You are about to drop the column `rtoName` on the `insurer_rto` table. All the data in the column will be lost.
  - You are about to drop the column `rto_region_id` on the `insurer_rto` table. All the data in the column will be lost.
  - You are about to drop the column `rto_zone_id` on the `insurer_rto` table. All the data in the column will be lost.
  - You are about to drop the column `state_id` on the `insurer_rto` table. All the data in the column will be lost.
  - You are about to drop the column `active` on the `insurer_state` table. All the data in the column will be lost.
  - You are about to drop the column `country_id` on the `insurer_state` table. All the data in the column will be lost.
  - You are about to drop the column `deleted` on the `insurer_state` table. All the data in the column will be lost.
  - You are about to drop the column `insurer_country_id` on the `insurer_state` table. All the data in the column will be lost.
  - You are about to drop the column `insurer_state_id` on the `insurer_state` table. All the data in the column will be lost.
  - You are about to drop the column `ipl_insurer_id` on the `insurer_state` table. All the data in the column will be lost.
  - You are about to drop the column `ipl_state_id` on the `insurer_state` table. All the data in the column will be lost.
  - You are about to drop the column `active` on the `motor_category_relation` table. All the data in the column will be lost.
  - You are about to drop the `insurer_mmv` table. If the table is not empty, all the data it contains will be lost.
  - A unique constraint covering the columns `[g_insurer_id,g_addon_id,is_deleted]` on the table `insurer_addon` will be added. If there are existing duplicate values, this will fail.
  - A unique constraint covering the columns `[g_insurer_id,code,is_deleted]` on the table `insurer_addon` will be added. If there are existing duplicate values, this will fail.
  - A unique constraint covering the columns `[g_insurer_id,name,is_deleted]` on the table `insurer_addon` will be added. If there are existing duplicate values, this will fail.
  - A unique constraint covering the columns `[g_product_id,g_policy_type_id,i_addon_id,is_deleted]` on the table `insurer_addon_map` will be added. If there are existing duplicate values, this will fail.
  - A unique constraint covering the columns `[g_insurer_id,g_bank_id,is_deleted]` on the table `insurer_bank` will be added. If there are existing duplicate values, this will fail.
  - A unique constraint covering the columns `[g_insurer_id,code,is_deleted]` on the table `insurer_bank` will be added. If there are existing duplicate values, this will fail.
  - A unique constraint covering the columns `[g_insurer_id,name,is_deleted]` on the table `insurer_bank` will be added. If there are existing duplicate values, this will fail.
  - A unique constraint covering the columns `[g_insurer_id,g_bank_branch_id,is_deleted]` on the table `insurer_bank_branch` will be added. If there are existing duplicate values, this will fail.
  - A unique constraint covering the columns `[g_insurer_id,code,is_deleted]` on the table `insurer_bank_branch` will be added. If there are existing duplicate values, this will fail.
  - A unique constraint covering the columns `[g_insurer_id,name,is_deleted]` on the table `insurer_bank_branch` will be added. If there are existing duplicate values, this will fail.
  - A unique constraint covering the columns `[g_insurer_id,branch_code,is_deleted]` on the table `insurer_bank_branch` will be added. If there are existing duplicate values, this will fail.
  - A unique constraint covering the columns `[g_insurer_id,m_body_style_id,is_deleted]` on the table `insurer_body_style` will be added. If there are existing duplicate values, this will fail.
  - A unique constraint covering the columns `[g_insurer_id,code,is_deleted]` on the table `insurer_body_style` will be added. If there are existing duplicate values, this will fail.
  - A unique constraint covering the columns `[g_insurer_id,m_body_type_id,is_deleted]` on the table `insurer_body_type` will be added. If there are existing duplicate values, this will fail.
  - A unique constraint covering the columns `[g_insurer_id,code,is_deleted]` on the table `insurer_body_type` will be added. If there are existing duplicate values, this will fail.
  - A unique constraint covering the columns `[g_insurer_id,g_city_id,is_deleted]` on the table `insurer_city` will be added. If there are existing duplicate values, this will fail.
  - A unique constraint covering the columns `[g_insurer_id,code,is_deleted]` on the table `insurer_city` will be added. If there are existing duplicate values, this will fail.
  - A unique constraint covering the columns `[g_insurer_id,i_district_id,name,is_deleted]` on the table `insurer_city` will be added. If there are existing duplicate values, this will fail.
  - A unique constraint covering the columns `[g_insurer_id,g_country_id,is_deleted]` on the table `insurer_country` will be added. If there are existing duplicate values, this will fail.
  - A unique constraint covering the columns `[g_insurer_id,country_code,is_deleted]` on the table `insurer_country` will be added. If there are existing duplicate values, this will fail.
  - A unique constraint covering the columns `[g_insurer_id,code,is_deleted]` on the table `insurer_country` will be added. If there are existing duplicate values, this will fail.
  - A unique constraint covering the columns `[g_insurer_id,g_coverage_id,is_deleted]` on the table `insurer_coverage` will be added. If there are existing duplicate values, this will fail.
  - A unique constraint covering the columns `[g_insurer_id,code,is_deleted]` on the table `insurer_coverage` will be added. If there are existing duplicate values, this will fail.
  - A unique constraint covering the columns `[g_insurer_id,name,g_coverage_type_id,is_deleted]` on the table `insurer_coverage` will be added. If there are existing duplicate values, this will fail.
  - A unique constraint covering the columns `[g_product_id,g_policy_type_id,i_coverage_id,is_deleted]` on the table `insurer_coverage_map` will be added. If there are existing duplicate values, this will fail.
  - A unique constraint covering the columns `[g_insurer_id,g_discount_id,is_deleted]` on the table `insurer_discount` will be added. If there are existing duplicate values, this will fail.
  - A unique constraint covering the columns `[g_insurer_id,code,is_deleted]` on the table `insurer_discount` will be added. If there are existing duplicate values, this will fail.
  - A unique constraint covering the columns `[g_insurer_id,name,is_deleted]` on the table `insurer_discount` will be added. If there are existing duplicate values, this will fail.
  - A unique constraint covering the columns `[g_product_id,g_policy_type_id,insurer_discount_id,is_deleted]` on the table `insurer_discount_map` will be added. If there are existing duplicate values, this will fail.
  - A unique constraint covering the columns `[g_insurer_id,g_district_id,is_deleted]` on the table `insurer_district` will be added. If there are existing duplicate values, this will fail.
  - A unique constraint covering the columns `[g_insurer_id,code,is_deleted]` on the table `insurer_district` will be added. If there are existing duplicate values, this will fail.
  - A unique constraint covering the columns `[g_insurer_id,i_state_id,name,is_deleted]` on the table `insurer_district` will be added. If there are existing duplicate values, this will fail.
  - A unique constraint covering the columns `[g_insurer_id,g_financer_id,is_deleted]` on the table `insurer_financer` will be added. If there are existing duplicate values, this will fail.
  - A unique constraint covering the columns `[g_insurer_id,code,is_deleted]` on the table `insurer_financer` will be added. If there are existing duplicate values, this will fail.
  - A unique constraint covering the columns `[g_insurer_id,name,is_deleted]` on the table `insurer_financer` will be added. If there are existing duplicate values, this will fail.
  - A unique constraint covering the columns `[g_insurer_id,category_name,is_deleted]` on the table `insurer_key_value_category` will be added. If there are existing duplicate values, this will fail.
  - A unique constraint covering the columns `[g_insurer_id,category_id,code,is_deleted]` on the table `insurer_key_value_store` will be added. If there are existing duplicate values, this will fail.
  - A unique constraint covering the columns `[g_insurer_id,category_id,key_name,is_deleted]` on the table `insurer_key_value_store` will be added. If there are existing duplicate values, this will fail.
  - A unique constraint covering the columns `[g_insurer_id,base_kvs_id,is_deleted]` on the table `insurer_key_value_store` will be added. If there are existing duplicate values, this will fail.
  - A unique constraint covering the columns `[g_insurer_id,m_make_id,is_deleted]` on the table `insurer_make` will be added. If there are existing duplicate values, this will fail.
  - A unique constraint covering the columns `[g_insurer_id,code,is_deleted]` on the table `insurer_make` will be added. If there are existing duplicate values, this will fail.
  - A unique constraint covering the columns `[g_insurer_id,m_model_id,is_deleted]` on the table `insurer_model` will be added. If there are existing duplicate values, this will fail.
  - A unique constraint covering the columns `[g_insurer_id,code,is_deleted]` on the table `insurer_model` will be added. If there are existing duplicate values, this will fail.
  - A unique constraint covering the columns `[g_insurer_id,g_pincode_id,is_deleted]` on the table `insurer_pincode` will be added. If there are existing duplicate values, this will fail.
  - A unique constraint covering the columns `[g_insurer_id,code,is_deleted]` on the table `insurer_pincode` will be added. If there are existing duplicate values, this will fail.
  - A unique constraint covering the columns `[g_insurer_id,pin_code,is_deleted]` on the table `insurer_pincode` will be added. If there are existing duplicate values, this will fail.
  - A unique constraint covering the columns `[g_insurer_id,g_prev_ins_id,is_deleted]` on the table `insurer_previous_insurer` will be added. If there are existing duplicate values, this will fail.
  - A unique constraint covering the columns `[g_insurer_id,code,is_deleted]` on the table `insurer_previous_insurer` will be added. If there are existing duplicate values, this will fail.
  - A unique constraint covering the columns `[g_insurer_id,prev_insurer_name,business_type,is_deleted]` on the table `insurer_previous_insurer` will be added. If there are existing duplicate values, this will fail.
  - A unique constraint covering the columns `[g_insurer_id,m_rto_id,is_deleted]` on the table `insurer_rto` will be added. If there are existing duplicate values, this will fail.
  - A unique constraint covering the columns `[g_insurer_id,rto_code,is_deleted]` on the table `insurer_rto` will be added. If there are existing duplicate values, this will fail.
  - A unique constraint covering the columns `[g_insurer_id,code,is_deleted]` on the table `insurer_rto` will be added. If there are existing duplicate values, this will fail.
  - A unique constraint covering the columns `[g_insurer_id,rto_name,is_deleted]` on the table `insurer_rto` will be added. If there are existing duplicate values, this will fail.
  - A unique constraint covering the columns `[g_insurer_id,g_state_id,is_deleted]` on the table `insurer_state` will be added. If there are existing duplicate values, this will fail.
  - A unique constraint covering the columns `[g_insurer_id,code,is_deleted]` on the table `insurer_state` will be added. If there are existing duplicate values, this will fail.
  - A unique constraint covering the columns `[g_insurer_id,state_code,is_deleted]` on the table `insurer_state` will be added. If there are existing duplicate values, this will fail.
  - A unique constraint covering the columns `[child_category_id,parent_category_id,is_deleted]` on the table `motor_category_relation` will be added. If there are existing duplicate values, this will fail.
  - Added the required column `code` to the `insurer_addon` table without a default value. This is not possible if the table is not empty.
  - Added the required column `g_addon_id` to the `insurer_addon` table without a default value. This is not possible if the table is not empty.
  - Added the required column `g_insurer_id` to the `insurer_addon` table without a default value. This is not possible if the table is not empty.
  - Added the required column `g_policy_type_id` to the `insurer_addon_map` table without a default value. This is not possible if the table is not empty.
  - Added the required column `g_product_id` to the `insurer_addon_map` table without a default value. This is not possible if the table is not empty.
  - Added the required column `i_addon_id` to the `insurer_addon_map` table without a default value. This is not possible if the table is not empty.
  - Added the required column `updated_at` to the `insurer_addon_map` table without a default value. This is not possible if the table is not empty.
  - Added the required column `code` to the `insurer_bank` table without a default value. This is not possible if the table is not empty.
  - Added the required column `g_bank_id` to the `insurer_bank` table without a default value. This is not possible if the table is not empty.
  - Added the required column `g_insurer_id` to the `insurer_bank` table without a default value. This is not possible if the table is not empty.
  - Added the required column `updated_at` to the `insurer_bank` table without a default value. This is not possible if the table is not empty.
  - Added the required column `g_bank_branch_id` to the `insurer_bank_branch` table without a default value. This is not possible if the table is not empty.
  - Added the required column `g_insurer_id` to the `insurer_bank_branch` table without a default value. This is not possible if the table is not empty.
  - Added the required column `i_bank_id` to the `insurer_bank_branch` table without a default value. This is not possible if the table is not empty.
  - Added the required column `updated_at` to the `insurer_bank_branch` table without a default value. This is not possible if the table is not empty.
  - Made the column `code` on table `insurer_bank_branch` required. This step will fail if there are existing NULL values in that column.
  - Added the required column `code` to the `insurer_body_style` table without a default value. This is not possible if the table is not empty.
  - Added the required column `g_insurer_id` to the `insurer_body_style` table without a default value. This is not possible if the table is not empty.
  - Added the required column `i_body_type_id` to the `insurer_body_style` table without a default value. This is not possible if the table is not empty.
  - Added the required column `m_body_style_id` to the `insurer_body_style` table without a default value. This is not possible if the table is not empty.
  - Added the required column `code` to the `insurer_body_type` table without a default value. This is not possible if the table is not empty.
  - Added the required column `g_insurer_id` to the `insurer_body_type` table without a default value. This is not possible if the table is not empty.
  - Added the required column `m_body_type_id` to the `insurer_body_type` table without a default value. This is not possible if the table is not empty.
  - Added the required column `code` to the `insurer_city` table without a default value. This is not possible if the table is not empty.
  - Added the required column `g_city_id` to the `insurer_city` table without a default value. This is not possible if the table is not empty.
  - Added the required column `g_insurer_id` to the `insurer_city` table without a default value. This is not possible if the table is not empty.
  - Added the required column `i_district_id` to the `insurer_city` table without a default value. This is not possible if the table is not empty.
  - Added the required column `country_code` to the `insurer_country` table without a default value. This is not possible if the table is not empty.
  - Added the required column `g_country_id` to the `insurer_country` table without a default value. This is not possible if the table is not empty.
  - Added the required column `g_insurer_id` to the `insurer_country` table without a default value. This is not possible if the table is not empty.
  - Added the required column `code` to the `insurer_coverage` table without a default value. This is not possible if the table is not empty.
  - Added the required column `g_coverage_id` to the `insurer_coverage` table without a default value. This is not possible if the table is not empty.
  - Added the required column `g_coverage_type_id` to the `insurer_coverage` table without a default value. This is not possible if the table is not empty.
  - Added the required column `g_insurer_id` to the `insurer_coverage` table without a default value. This is not possible if the table is not empty.
  - Added the required column `g_policy_type_id` to the `insurer_coverage_map` table without a default value. This is not possible if the table is not empty.
  - Added the required column `g_product_id` to the `insurer_coverage_map` table without a default value. This is not possible if the table is not empty.
  - Added the required column `i_coverage_id` to the `insurer_coverage_map` table without a default value. This is not possible if the table is not empty.
  - Added the required column `updated_at` to the `insurer_coverage_map` table without a default value. This is not possible if the table is not empty.
  - Added the required column `code` to the `insurer_discount` table without a default value. This is not possible if the table is not empty.
  - Added the required column `g_discount_id` to the `insurer_discount` table without a default value. This is not possible if the table is not empty.
  - Added the required column `g_insurer_id` to the `insurer_discount` table without a default value. This is not possible if the table is not empty.
  - Added the required column `g_policy_type_id` to the `insurer_discount_map` table without a default value. This is not possible if the table is not empty.
  - Added the required column `g_product_id` to the `insurer_discount_map` table without a default value. This is not possible if the table is not empty.
  - Added the required column `updated_at` to the `insurer_discount_map` table without a default value. This is not possible if the table is not empty.
  - Added the required column `code` to the `insurer_district` table without a default value. This is not possible if the table is not empty.
  - Added the required column `g_district_id` to the `insurer_district` table without a default value. This is not possible if the table is not empty.
  - Added the required column `g_insurer_id` to the `insurer_district` table without a default value. This is not possible if the table is not empty.
  - Added the required column `i_state_id` to the `insurer_district` table without a default value. This is not possible if the table is not empty.
  - Added the required column `code` to the `insurer_financer` table without a default value. This is not possible if the table is not empty.
  - Added the required column `g_financer_id` to the `insurer_financer` table without a default value. This is not possible if the table is not empty.
  - Added the required column `g_insurer_id` to the `insurer_financer` table without a default value. This is not possible if the table is not empty.
  - Added the required column `updated_at` to the `insurer_financer` table without a default value. This is not possible if the table is not empty.
  - Added the required column `base_kvs_id` to the `insurer_key_value_store` table without a default value. This is not possible if the table is not empty.
  - Added the required column `code` to the `insurer_key_value_store` table without a default value. This is not possible if the table is not empty.
  - Added the required column `g_insurer_id` to the `insurer_key_value_store` table without a default value. This is not possible if the table is not empty.
  - Added the required column `code` to the `insurer_make` table without a default value. This is not possible if the table is not empty.
  - Added the required column `g_insurer_id` to the `insurer_make` table without a default value. This is not possible if the table is not empty.
  - Added the required column `m_make_id` to the `insurer_make` table without a default value. This is not possible if the table is not empty.
  - Added the required column `code` to the `insurer_model` table without a default value. This is not possible if the table is not empty.
  - Added the required column `g_insurer_id` to the `insurer_model` table without a default value. This is not possible if the table is not empty.
  - Added the required column `i_make_id` to the `insurer_model` table without a default value. This is not possible if the table is not empty.
  - Added the required column `m_model_id` to the `insurer_model` table without a default value. This is not possible if the table is not empty.
  - Added the required column `code` to the `insurer_pincode` table without a default value. This is not possible if the table is not empty.
  - Added the required column `g_insurer_id` to the `insurer_pincode` table without a default value. This is not possible if the table is not empty.
  - Added the required column `g_pincode_id` to the `insurer_pincode` table without a default value. This is not possible if the table is not empty.
  - Added the required column `i_city_id` to the `insurer_pincode` table without a default value. This is not possible if the table is not empty.
  - Added the required column `business_type` to the `insurer_previous_insurer` table without a default value. This is not possible if the table is not empty.
  - Added the required column `code` to the `insurer_previous_insurer` table without a default value. This is not possible if the table is not empty.
  - Added the required column `g_insurer_id` to the `insurer_previous_insurer` table without a default value. This is not possible if the table is not empty.
  - Added the required column `g_prev_ins_id` to the `insurer_previous_insurer` table without a default value. This is not possible if the table is not empty.
  - Added the required column `code` to the `insurer_rto` table without a default value. This is not possible if the table is not empty.
  - Added the required column `g_insurer_id` to the `insurer_rto` table without a default value. This is not possible if the table is not empty.
  - Added the required column `i_city_id` to the `insurer_rto` table without a default value. This is not possible if the table is not empty.
  - Added the required column `m_rto_id` to the `insurer_rto` table without a default value. This is not possible if the table is not empty.
  - Added the required column `rto_code` to the `insurer_rto` table without a default value. This is not possible if the table is not empty.
  - Added the required column `rto_name` to the `insurer_rto` table without a default value. This is not possible if the table is not empty.
  - Added the required column `g_insurer_id` to the `insurer_state` table without a default value. This is not possible if the table is not empty.
  - Added the required column `g_state_id` to the `insurer_state` table without a default value. This is not possible if the table is not empty.
  - Added the required column `i_country_id` to the `insurer_state` table without a default value. This is not possible if the table is not empty.
  - Added the required column `state_code` to the `insurer_state` table without a default value. This is not possible if the table is not empty.
  - Added the required column `updated_at` to the `motor_category_relation` table without a default value. This is not possible if the table is not empty.

*/
-- CreateEnum
CREATE TYPE "BusinessType" AS ENUM ('tp', 'rollover');

-- DropForeignKey
ALTER TABLE "public"."insurer_addon_map" DROP CONSTRAINT "insurer_addon_map_insurer_addon_id_fkey";

-- DropForeignKey
ALTER TABLE "public"."insurer_bank_branch" DROP CONSTRAINT "insurer_bank_branch_bank_id_fkey";

-- DropForeignKey
ALTER TABLE "public"."insurer_body_style" DROP CONSTRAINT "insurer_body_style_body_type_id_fkey";

-- DropForeignKey
ALTER TABLE "public"."insurer_city" DROP CONSTRAINT "insurer_city_district_id_fkey";

-- DropForeignKey
ALTER TABLE "public"."insurer_coverage_map" DROP CONSTRAINT "insurer_coverage_map_insurer_coverage_id_fkey";

-- DropForeignKey
ALTER TABLE "public"."insurer_district" DROP CONSTRAINT "insurer_district_state_id_fkey";

-- DropForeignKey
ALTER TABLE "public"."insurer_mmv" DROP CONSTRAINT "insurer_mmv_body_style_id_fkey";

-- DropForeignKey
ALTER TABLE "public"."insurer_mmv" DROP CONSTRAINT "insurer_mmv_body_type_id_fkey";

-- DropForeignKey
ALTER TABLE "public"."insurer_mmv" DROP CONSTRAINT "insurer_mmv_fuel_type_id_fkey";

-- DropForeignKey
ALTER TABLE "public"."insurer_mmv" DROP CONSTRAINT "insurer_mmv_make_id_fkey";

-- DropForeignKey
ALTER TABLE "public"."insurer_mmv" DROP CONSTRAINT "insurer_mmv_model_id_fkey";

-- DropForeignKey
ALTER TABLE "public"."insurer_model" DROP CONSTRAINT "insurer_model_make_id_fkey";

-- DropForeignKey
ALTER TABLE "public"."insurer_pincode" DROP CONSTRAINT "insurer_pincode_city_id_fkey";

-- DropForeignKey
ALTER TABLE "public"."insurer_pincode" DROP CONSTRAINT "insurer_pincode_country_id_fkey";

-- DropForeignKey
ALTER TABLE "public"."insurer_pincode" DROP CONSTRAINT "insurer_pincode_district_id_fkey";

-- DropForeignKey
ALTER TABLE "public"."insurer_pincode" DROP CONSTRAINT "insurer_pincode_state_id_fkey";

-- DropForeignKey
ALTER TABLE "public"."insurer_rto" DROP CONSTRAINT "insurer_rto_city_id_fkey";

-- DropForeignKey
ALTER TABLE "public"."insurer_rto" DROP CONSTRAINT "insurer_rto_district_id_fkey";

-- DropForeignKey
ALTER TABLE "public"."insurer_rto" DROP CONSTRAINT "insurer_rto_rto_region_id_fkey";

-- DropForeignKey
ALTER TABLE "public"."insurer_rto" DROP CONSTRAINT "insurer_rto_rto_zone_id_fkey";

-- DropForeignKey
ALTER TABLE "public"."insurer_rto" DROP CONSTRAINT "insurer_rto_state_id_fkey";

-- DropForeignKey
ALTER TABLE "public"."insurer_state" DROP CONSTRAINT "insurer_state_country_id_fkey";

-- DropIndex
DROP INDEX "public"."insurer_addon_active_deleted_idx";

-- DropIndex
DROP INDEX "public"."insurer_addon_ins_addon_id_idx";

-- DropIndex
DROP INDEX "public"."insurer_addon_ipl_addon_id_idx";

-- DropIndex
DROP INDEX "public"."insurer_addon_ipl_insurer_id_idx";

-- DropIndex
DROP INDEX "public"."insurer_addon_map_internal_product_id_insurer_addon_id_key";

-- DropIndex
DROP INDEX "public"."insurer_bank_ipl_insurer_id_insurer_bank_id_key";

-- DropIndex
DROP INDEX "public"."insurer_bank_branch_ipl_insurer_id_insurer_branch_id_key";

-- DropIndex
DROP INDEX "public"."insurer_body_style_body_type_id_name_key";

-- DropIndex
DROP INDEX "public"."insurer_body_type_ipl_insurer_id_name_key";

-- DropIndex
DROP INDEX "public"."insurer_city_insurer_district_id_idx";

-- DropIndex
DROP INDEX "public"."insurer_city_insurer_district_id_name_key";

-- DropIndex
DROP INDEX "public"."insurer_country_code_key";

-- DropIndex
DROP INDEX "public"."insurer_country_name_key";

-- DropIndex
DROP INDEX "public"."insurer_coverage_active_deleted_idx";

-- DropIndex
DROP INDEX "public"."insurer_coverage_coverage_type_id_idx";

-- DropIndex
DROP INDEX "public"."insurer_coverage_ipl_coverage_id_idx";

-- DropIndex
DROP INDEX "public"."insurer_coverage_ipl_insurer_id_idx";

-- DropIndex
DROP INDEX "public"."insurer_coverage_map_internal_product_id_insurer_coverage_i_key";

-- DropIndex
DROP INDEX "public"."insurer_discount_active_deleted_idx";

-- DropIndex
DROP INDEX "public"."insurer_discount_ins_discount_id_idx";

-- DropIndex
DROP INDEX "public"."insurer_discount_ipl_discount_id_idx";

-- DropIndex
DROP INDEX "public"."insurer_discount_ipl_insurer_id_idx";

-- DropIndex
DROP INDEX "public"."insurer_discount_map_internal_product_id_insurer_discount_i_key";

-- DropIndex
DROP INDEX "public"."insurer_district_insurer_state_id_ipl_insurer_id_idx";

-- DropIndex
DROP INDEX "public"."insurer_district_insurer_state_id_name_key";

-- DropIndex
DROP INDEX "public"."insurer_financer_ipl_insurer_id_insurer_financer_id_key";

-- DropIndex
DROP INDEX "public"."idx_ikvc_is_active_deleted";

-- DropIndex
DROP INDEX "public"."insurer_key_value_category_category_name_key";

-- DropIndex
DROP INDEX "public"."idx_insurer_category_active";

-- DropIndex
DROP INDEX "public"."idx_insurer_category_order";

-- DropIndex
DROP INDEX "public"."idx_insurer_kvs_hierarchy";

-- DropIndex
DROP INDEX "public"."idx_insurer_value_lookup";

-- DropIndex
DROP INDEX "public"."insurer_key_value_store_category_id_key_name_key";

-- DropIndex
DROP INDEX "public"."insurer_make_ipl_insurer_id_name_key";

-- DropIndex
DROP INDEX "public"."insurer_model_make_id_insurer_model_id_key";

-- DropIndex
DROP INDEX "public"."insurer_pincode_insurer_district_id_pin_code_idx";

-- DropIndex
DROP INDEX "public"."insurer_pincode_insurer_state_id_pin_code_idx";

-- DropIndex
DROP INDEX "public"."insurer_pincode_pin_code_city_id_key";

-- DropIndex
DROP INDEX "public"."insurer_previous_insurer_active_deleted_idx";

-- DropIndex
DROP INDEX "public"."insurer_previous_insurer_ipl_business_type_id_idx";

-- DropIndex
DROP INDEX "public"."insurer_previous_insurer_ipl_insurer_id_idx";

-- DropIndex
DROP INDEX "public"."insurer_previous_insurer_ipl_prev_ins_id_idx";

-- DropIndex
DROP INDEX "public"."insurer_rto_ipl_insurer_id_iplRtoId_key";

-- DropIndex
DROP INDEX "public"."insurer_state_insurer_country_id_code_key";

-- DropIndex
DROP INDEX "public"."insurer_state_insurer_country_id_ipl_insurer_id_idx";

-- DropIndex
DROP INDEX "public"."insurer_state_insurer_country_id_name_key";

-- DropIndex
DROP INDEX "public"."motor_category_relation_child_category_id_parent_category_i_key";

-- AlterTable
ALTER TABLE "insurer_addon" DROP COLUMN "active",
DROP COLUMN "deleted",
DROP COLUMN "ins_addon_id",
DROP COLUMN "ipl_addon_id",
DROP COLUMN "ipl_insurer_id",
ADD COLUMN     "code" TEXT NOT NULL,
ADD COLUMN     "deleted_at" TIMESTAMP(3),
ADD COLUMN     "deleted_by" TEXT,
ADD COLUMN     "g_addon_id" TEXT NOT NULL,
ADD COLUMN     "g_insurer_id" TEXT NOT NULL,
ADD COLUMN     "is_active" BOOLEAN NOT NULL DEFAULT true,
ADD COLUMN     "is_deleted" BOOLEAN NOT NULL DEFAULT false;

-- AlterTable
ALTER TABLE "insurer_addon_map" DROP COLUMN "insurer_addon_id",
DROP COLUMN "internal_policy_type_id",
DROP COLUMN "internal_product_id",
DROP COLUMN "ipl_policy_type_id",
DROP COLUMN "ipl_product_id",
ADD COLUMN     "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
ADD COLUMN     "created_by" TEXT,
ADD COLUMN     "deleted_at" TIMESTAMP(3),
ADD COLUMN     "deleted_by" TEXT,
ADD COLUMN     "g_policy_type_id" TEXT NOT NULL,
ADD COLUMN     "g_product_id" TEXT NOT NULL,
ADD COLUMN     "i_addon_id" TEXT NOT NULL,
ADD COLUMN     "is_active" BOOLEAN NOT NULL DEFAULT true,
ADD COLUMN     "is_deleted" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "updated_at" TIMESTAMP(3) NOT NULL,
ADD COLUMN     "updated_by" TEXT;

-- AlterTable
ALTER TABLE "insurer_bank" DROP COLUMN "active",
DROP COLUMN "createdAt",
DROP COLUMN "createdBy",
DROP COLUMN "deleted",
DROP COLUMN "insurer_bank_id",
DROP COLUMN "ipl_bank_id",
DROP COLUMN "ipl_insurer_id",
DROP COLUMN "updatedAt",
DROP COLUMN "updatedBy",
ADD COLUMN     "code" TEXT NOT NULL,
ADD COLUMN     "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
ADD COLUMN     "created_by" TEXT,
ADD COLUMN     "deleted_at" TIMESTAMP(3),
ADD COLUMN     "deleted_by" TEXT,
ADD COLUMN     "g_bank_id" TEXT NOT NULL,
ADD COLUMN     "g_insurer_id" TEXT NOT NULL,
ADD COLUMN     "is_active" BOOLEAN NOT NULL DEFAULT true,
ADD COLUMN     "is_deleted" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "updated_at" TIMESTAMP(3) NOT NULL,
ADD COLUMN     "updated_by" TEXT;

-- AlterTable
ALTER TABLE "insurer_bank_branch" DROP COLUMN "active",
DROP COLUMN "bank_id",
DROP COLUMN "createdAt",
DROP COLUMN "createdBy",
DROP COLUMN "deleted",
DROP COLUMN "insurer_bank_id",
DROP COLUMN "insurer_branch_id",
DROP COLUMN "ipl_bank_branch_id",
DROP COLUMN "ipl_insurer_id",
DROP COLUMN "updatedAt",
DROP COLUMN "updatedBy",
ADD COLUMN     "branch_code" TEXT,
ADD COLUMN     "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
ADD COLUMN     "created_by" TEXT,
ADD COLUMN     "deleted_at" TIMESTAMP(3),
ADD COLUMN     "deleted_by" TEXT,
ADD COLUMN     "g_bank_branch_id" TEXT NOT NULL,
ADD COLUMN     "g_insurer_id" TEXT NOT NULL,
ADD COLUMN     "i_bank_id" TEXT NOT NULL,
ADD COLUMN     "is_active" BOOLEAN NOT NULL DEFAULT true,
ADD COLUMN     "is_deleted" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "updated_at" TIMESTAMP(3) NOT NULL,
ADD COLUMN     "updated_by" TEXT,
ALTER COLUMN "code" SET NOT NULL;

-- AlterTable
ALTER TABLE "insurer_body_style" DROP COLUMN "active",
DROP COLUMN "body_type_id",
DROP COLUMN "deleted",
DROP COLUMN "insurer_body_style_id",
DROP COLUMN "insurer_body_type_id",
DROP COLUMN "ipl_body_style_id",
DROP COLUMN "ipl_insurer_id",
ADD COLUMN     "code" TEXT NOT NULL,
ADD COLUMN     "deleted_at" TIMESTAMP(3),
ADD COLUMN     "deleted_by" TEXT,
ADD COLUMN     "g_insurer_id" TEXT NOT NULL,
ADD COLUMN     "i_body_type_id" TEXT NOT NULL,
ADD COLUMN     "is_active" BOOLEAN NOT NULL DEFAULT true,
ADD COLUMN     "is_deleted" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "m_body_style_id" TEXT NOT NULL;

-- AlterTable
ALTER TABLE "insurer_body_type" DROP COLUMN "active",
DROP COLUMN "deleted",
DROP COLUMN "insurer_body_type_id",
DROP COLUMN "ipl_body_type_id",
DROP COLUMN "ipl_insurer_id",
ADD COLUMN     "code" TEXT NOT NULL,
ADD COLUMN     "deleted_at" TIMESTAMP(3),
ADD COLUMN     "deleted_by" TEXT,
ADD COLUMN     "g_insurer_id" TEXT NOT NULL,
ADD COLUMN     "is_active" BOOLEAN NOT NULL DEFAULT true,
ADD COLUMN     "is_deleted" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "m_body_type_id" TEXT NOT NULL;

-- AlterTable
ALTER TABLE "insurer_city" DROP COLUMN "active",
DROP COLUMN "deleted",
DROP COLUMN "district_id",
DROP COLUMN "insurer_city_id",
DROP COLUMN "insurer_district_id",
DROP COLUMN "ipl_city_id",
DROP COLUMN "ipl_insurer_id",
ADD COLUMN     "code" TEXT NOT NULL,
ADD COLUMN     "deleted_at" TIMESTAMP(3),
ADD COLUMN     "deleted_by" TEXT,
ADD COLUMN     "g_city_id" TEXT NOT NULL,
ADD COLUMN     "g_insurer_id" TEXT NOT NULL,
ADD COLUMN     "i_district_id" TEXT NOT NULL,
ADD COLUMN     "is_active" BOOLEAN NOT NULL DEFAULT true,
ADD COLUMN     "is_deleted" BOOLEAN NOT NULL DEFAULT false;

-- AlterTable
ALTER TABLE "insurer_country" DROP COLUMN "active",
DROP COLUMN "deleted",
DROP COLUMN "insurer_country_id",
DROP COLUMN "ipl_country_id",
DROP COLUMN "ipl_insurer_id",
ADD COLUMN     "country_code" TEXT NOT NULL,
ADD COLUMN     "deleted_at" TIMESTAMP(3),
ADD COLUMN     "deleted_by" TEXT,
ADD COLUMN     "g_country_id" TEXT NOT NULL,
ADD COLUMN     "g_insurer_id" TEXT NOT NULL,
ADD COLUMN     "is_active" BOOLEAN NOT NULL DEFAULT true,
ADD COLUMN     "is_deleted" BOOLEAN NOT NULL DEFAULT false;

-- AlterTable
ALTER TABLE "insurer_coverage" DROP COLUMN "active",
DROP COLUMN "coverage_type_id",
DROP COLUMN "deleted",
DROP COLUMN "ins_coverage_id",
DROP COLUMN "ipl_coverage_id",
DROP COLUMN "ipl_coverage_type_id",
DROP COLUMN "ipl_insurer_id",
ADD COLUMN     "code" TEXT NOT NULL,
ADD COLUMN     "deleted_at" TIMESTAMP(3),
ADD COLUMN     "deleted_by" TEXT,
ADD COLUMN     "g_coverage_id" TEXT NOT NULL,
ADD COLUMN     "g_coverage_type_id" TEXT NOT NULL,
ADD COLUMN     "g_insurer_id" TEXT NOT NULL,
ADD COLUMN     "is_active" BOOLEAN NOT NULL DEFAULT true,
ADD COLUMN     "is_deleted" BOOLEAN NOT NULL DEFAULT false;

-- AlterTable
ALTER TABLE "insurer_coverage_map" DROP COLUMN "insurer_coverage_id",
DROP COLUMN "internal_policy_type_id",
DROP COLUMN "internal_product_id",
DROP COLUMN "ipl_policy_type_id",
DROP COLUMN "ipl_product_id",
ADD COLUMN     "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
ADD COLUMN     "created_by" TEXT,
ADD COLUMN     "deleted_at" TIMESTAMP(3),
ADD COLUMN     "deleted_by" TEXT,
ADD COLUMN     "g_policy_type_id" TEXT NOT NULL,
ADD COLUMN     "g_product_id" TEXT NOT NULL,
ADD COLUMN     "i_coverage_id" TEXT NOT NULL,
ADD COLUMN     "is_active" BOOLEAN NOT NULL DEFAULT true,
ADD COLUMN     "is_deleted" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "updated_at" TIMESTAMP(3) NOT NULL,
ADD COLUMN     "updated_by" TEXT;

-- AlterTable
ALTER TABLE "insurer_discount" DROP COLUMN "active",
DROP COLUMN "deleted",
DROP COLUMN "ins_discount_id",
DROP COLUMN "ipl_discount_id",
DROP COLUMN "ipl_insurer_id",
ADD COLUMN     "code" TEXT NOT NULL,
ADD COLUMN     "deleted_at" TIMESTAMP(3),
ADD COLUMN     "deleted_by" TEXT,
ADD COLUMN     "g_discount_id" TEXT NOT NULL,
ADD COLUMN     "g_insurer_id" TEXT NOT NULL,
ADD COLUMN     "is_active" BOOLEAN NOT NULL DEFAULT true,
ADD COLUMN     "is_deleted" BOOLEAN NOT NULL DEFAULT false;

-- AlterTable
ALTER TABLE "insurer_discount_map" DROP COLUMN "internal_policy_type_id",
DROP COLUMN "internal_product_id",
DROP COLUMN "ipl_policy_type_id",
DROP COLUMN "ipl_product_id",
ADD COLUMN     "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
ADD COLUMN     "created_by" TEXT,
ADD COLUMN     "deleted_at" TIMESTAMP(3),
ADD COLUMN     "deleted_by" TEXT,
ADD COLUMN     "g_policy_type_id" TEXT NOT NULL,
ADD COLUMN     "g_product_id" TEXT NOT NULL,
ADD COLUMN     "is_active" BOOLEAN NOT NULL DEFAULT true,
ADD COLUMN     "is_deleted" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "updated_at" TIMESTAMP(3) NOT NULL,
ADD COLUMN     "updated_by" TEXT;

-- AlterTable
ALTER TABLE "insurer_district" DROP COLUMN "active",
DROP COLUMN "deleted",
DROP COLUMN "insurer_district_id",
DROP COLUMN "insurer_state_id",
DROP COLUMN "ipl_district_id",
DROP COLUMN "ipl_insurer_id",
DROP COLUMN "state_id",
ADD COLUMN     "code" TEXT NOT NULL,
ADD COLUMN     "deleted_at" TIMESTAMP(3),
ADD COLUMN     "deleted_by" TEXT,
ADD COLUMN     "g_district_id" TEXT NOT NULL,
ADD COLUMN     "g_insurer_id" TEXT NOT NULL,
ADD COLUMN     "i_state_id" TEXT NOT NULL,
ADD COLUMN     "is_active" BOOLEAN NOT NULL DEFAULT true,
ADD COLUMN     "is_deleted" BOOLEAN NOT NULL DEFAULT false;

-- AlterTable
ALTER TABLE "insurer_financer" DROP COLUMN "active",
DROP COLUMN "createdAt",
DROP COLUMN "createdBy",
DROP COLUMN "deleted",
DROP COLUMN "insurer_financer_id",
DROP COLUMN "ipl_financer_id",
DROP COLUMN "ipl_insurer_id",
DROP COLUMN "updatedAt",
DROP COLUMN "updatedBy",
ADD COLUMN     "code" TEXT NOT NULL,
ADD COLUMN     "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
ADD COLUMN     "created_by" TEXT,
ADD COLUMN     "deleted_at" TIMESTAMP(3),
ADD COLUMN     "deleted_by" TEXT,
ADD COLUMN     "g_financer_id" TEXT NOT NULL,
ADD COLUMN     "g_insurer_id" TEXT NOT NULL,
ADD COLUMN     "is_active" BOOLEAN NOT NULL DEFAULT true,
ADD COLUMN     "is_deleted" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "updated_at" TIMESTAMP(3) NOT NULL,
ADD COLUMN     "updated_by" TEXT;

-- AlterTable
ALTER TABLE "insurer_key_value_category" DROP COLUMN "active",
DROP COLUMN "deleted",
DROP COLUMN "ipl_id_format",
DROP COLUMN "ipl_insurer_id",
ADD COLUMN     "deleted_at" TIMESTAMP(3),
ADD COLUMN     "deleted_by" TEXT,
ADD COLUMN     "g_insurer_id" TEXT,
ADD COLUMN     "is_active" BOOLEAN NOT NULL DEFAULT true,
ADD COLUMN     "is_deleted" BOOLEAN NOT NULL DEFAULT false;

-- AlterTable
ALTER TABLE "insurer_key_value_store" DROP COLUMN "active",
DROP COLUMN "deleted",
DROP COLUMN "insurer_value_id",
DROP COLUMN "ipl_id",
DROP COLUMN "ipl_insurer_id",
DROP COLUMN "sort_order",
ADD COLUMN     "base_kvs_id" TEXT NOT NULL,
ADD COLUMN     "code" TEXT NOT NULL,
ADD COLUMN     "deleted_at" TIMESTAMP(3),
ADD COLUMN     "deleted_by" TEXT,
ADD COLUMN     "g_insurer_id" TEXT NOT NULL,
ADD COLUMN     "is_active" BOOLEAN NOT NULL DEFAULT true,
ADD COLUMN     "is_deleted" BOOLEAN NOT NULL DEFAULT false;

-- AlterTable
ALTER TABLE "insurer_make" DROP COLUMN "active",
DROP COLUMN "deleted",
DROP COLUMN "insurer_make_id",
DROP COLUMN "ipl_insurer_id",
DROP COLUMN "ipl_make_id",
ADD COLUMN     "code" TEXT NOT NULL,
ADD COLUMN     "deleted_at" TIMESTAMP(3),
ADD COLUMN     "deleted_by" TEXT,
ADD COLUMN     "g_insurer_id" TEXT NOT NULL,
ADD COLUMN     "is_active" BOOLEAN NOT NULL DEFAULT true,
ADD COLUMN     "is_deleted" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "m_make_id" TEXT NOT NULL;

-- AlterTable
ALTER TABLE "insurer_model" DROP COLUMN "active",
DROP COLUMN "deleted",
DROP COLUMN "insurer_make_id",
DROP COLUMN "insurer_model_id",
DROP COLUMN "ipl_insurer_id",
DROP COLUMN "ipl_model_id",
DROP COLUMN "make_id",
ADD COLUMN     "code" TEXT NOT NULL,
ADD COLUMN     "deleted_at" TIMESTAMP(3),
ADD COLUMN     "deleted_by" TEXT,
ADD COLUMN     "g_insurer_id" TEXT NOT NULL,
ADD COLUMN     "i_make_id" TEXT NOT NULL,
ADD COLUMN     "is_active" BOOLEAN NOT NULL DEFAULT true,
ADD COLUMN     "is_deleted" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "m_model_id" TEXT NOT NULL;

-- AlterTable
ALTER TABLE "insurer_pincode" DROP COLUMN "active",
DROP COLUMN "city_id",
DROP COLUMN "country_id",
DROP COLUMN "deleted",
DROP COLUMN "district_id",
DROP COLUMN "insurer_city_id",
DROP COLUMN "insurer_country_id",
DROP COLUMN "insurer_district_id",
DROP COLUMN "insurer_state_id",
DROP COLUMN "ipl_insurer_id",
DROP COLUMN "ipl_pincode_id",
DROP COLUMN "state_id",
ADD COLUMN     "code" TEXT NOT NULL,
ADD COLUMN     "deleted_at" TIMESTAMP(3),
ADD COLUMN     "deleted_by" TEXT,
ADD COLUMN     "g_insurer_id" TEXT NOT NULL,
ADD COLUMN     "g_pincode_id" TEXT NOT NULL,
ADD COLUMN     "i_city_id" TEXT NOT NULL,
ADD COLUMN     "is_active" BOOLEAN NOT NULL DEFAULT true,
ADD COLUMN     "is_deleted" BOOLEAN NOT NULL DEFAULT false;

-- AlterTable
ALTER TABLE "insurer_previous_insurer" DROP COLUMN "active",
DROP COLUMN "deleted",
DROP COLUMN "ipl_business_type_id",
DROP COLUMN "ipl_insurer_id",
DROP COLUMN "ipl_prev_ins_id",
DROP COLUMN "prev_ins_Id",
ADD COLUMN     "business_type" "BusinessType" NOT NULL,
ADD COLUMN     "code" TEXT NOT NULL,
ADD COLUMN     "deleted_at" TIMESTAMP(3),
ADD COLUMN     "deleted_by" TEXT,
ADD COLUMN     "g_insurer_id" TEXT NOT NULL,
ADD COLUMN     "g_prev_ins_id" TEXT NOT NULL,
ADD COLUMN     "is_active" BOOLEAN NOT NULL DEFAULT true,
ADD COLUMN     "is_deleted" BOOLEAN NOT NULL DEFAULT false;

-- AlterTable
ALTER TABLE "insurer_rto" DROP COLUMN "active",
DROP COLUMN "city_id",
DROP COLUMN "deleted",
DROP COLUMN "district_id",
DROP COLUMN "insurerRtoId",
DROP COLUMN "insurer_city_id",
DROP COLUMN "insurer_district_id",
DROP COLUMN "insurer_rto_region_id",
DROP COLUMN "insurer_rto_zone_id",
DROP COLUMN "insurer_state_id",
DROP COLUMN "iplRtoId",
DROP COLUMN "ipl_insurer_id",
DROP COLUMN "rtoCode",
DROP COLUMN "rtoName",
DROP COLUMN "rto_region_id",
DROP COLUMN "rto_zone_id",
DROP COLUMN "state_id",
ADD COLUMN     "code" TEXT NOT NULL,
ADD COLUMN     "deleted_at" TIMESTAMP(3),
ADD COLUMN     "deleted_by" TEXT,
ADD COLUMN     "g_insurer_id" TEXT NOT NULL,
ADD COLUMN     "i_city_id" TEXT NOT NULL,
ADD COLUMN     "i_rto_region_id" TEXT,
ADD COLUMN     "i_rto_zone_id" TEXT,
ADD COLUMN     "is_active" BOOLEAN NOT NULL DEFAULT true,
ADD COLUMN     "is_deleted" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "m_rto_id" TEXT NOT NULL,
ADD COLUMN     "rto_code" TEXT NOT NULL,
ADD COLUMN     "rto_name" TEXT NOT NULL;

-- AlterTable
ALTER TABLE "insurer_state" DROP COLUMN "active",
DROP COLUMN "country_id",
DROP COLUMN "deleted",
DROP COLUMN "insurer_country_id",
DROP COLUMN "insurer_state_id",
DROP COLUMN "ipl_insurer_id",
DROP COLUMN "ipl_state_id",
ADD COLUMN     "deleted_at" TIMESTAMP(3),
ADD COLUMN     "deleted_by" TEXT,
ADD COLUMN     "g_insurer_id" TEXT NOT NULL,
ADD COLUMN     "g_state_id" TEXT NOT NULL,
ADD COLUMN     "i_country_id" TEXT NOT NULL,
ADD COLUMN     "is_active" BOOLEAN NOT NULL DEFAULT true,
ADD COLUMN     "is_deleted" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "state_code" TEXT NOT NULL;

-- AlterTable
ALTER TABLE "motor_category_relation" DROP COLUMN "active",
ADD COLUMN     "created_by" TEXT,
ADD COLUMN     "deleted_at" TIMESTAMP(3),
ADD COLUMN     "deleted_by" TEXT,
ADD COLUMN     "is_active" BOOLEAN NOT NULL DEFAULT true,
ADD COLUMN     "is_deleted" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "updated_at" TIMESTAMP(3) NOT NULL,
ADD COLUMN     "updated_by" TEXT;

-- DropTable
DROP TABLE "public"."insurer_mmv";

-- CreateTable
CREATE TABLE "insurer_variant" (
    "id" TEXT NOT NULL,
    "g_insurer_id" TEXT NOT NULL,
    "m_variant_id" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "i_model_id" TEXT NOT NULL,
    "i_fuel_type_id" TEXT NOT NULL,
    "i_body_type_id" TEXT,
    "i_body_style_id" TEXT,
    "engine_capacity" INTEGER,
    "seat_capacity" INTEGER,
    "carrying_capacity" INTEGER,
    "wheels" INTEGER,
    "launch_year" INTEGER,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "is_deleted" BOOLEAN NOT NULL DEFAULT false,
    "created_by" TEXT,
    "updated_by" TEXT,
    "deleted_by" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    "deleted_at" TIMESTAMP(3),

    CONSTRAINT "insurer_variant_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "insurer_variant_g_insurer_id_idx" ON "insurer_variant"("g_insurer_id");

-- CreateIndex
CREATE INDEX "insurer_variant_i_model_id_idx" ON "insurer_variant"("i_model_id");

-- CreateIndex
CREATE INDEX "insurer_variant_i_body_type_id_idx" ON "insurer_variant"("i_body_type_id");

-- CreateIndex
CREATE INDEX "insurer_variant_i_body_style_id_idx" ON "insurer_variant"("i_body_style_id");

-- CreateIndex
CREATE INDEX "insurer_variant_i_fuel_type_id_idx" ON "insurer_variant"("i_fuel_type_id");

-- CreateIndex
CREATE INDEX "insurer_variant_is_active_idx" ON "insurer_variant"("is_active");

-- CreateIndex
CREATE INDEX "insurer_variant_is_deleted_idx" ON "insurer_variant"("is_deleted");

-- CreateIndex
CREATE UNIQUE INDEX "insurer_variant_g_insurer_id_m_variant_id_is_deleted_key" ON "insurer_variant"("g_insurer_id", "m_variant_id", "is_deleted");

-- CreateIndex
CREATE UNIQUE INDEX "insurer_variant_g_insurer_id_code_is_deleted_key" ON "insurer_variant"("g_insurer_id", "code", "is_deleted");

-- CreateIndex
CREATE INDEX "insurer_addon_g_insurer_id_idx" ON "insurer_addon"("g_insurer_id");

-- CreateIndex
CREATE INDEX "insurer_addon_g_addon_id_idx" ON "insurer_addon"("g_addon_id");

-- CreateIndex
CREATE INDEX "insurer_addon_code_idx" ON "insurer_addon"("code");

-- CreateIndex
CREATE INDEX "insurer_addon_name_idx" ON "insurer_addon"("name");

-- CreateIndex
CREATE INDEX "insurer_addon_is_active_idx" ON "insurer_addon"("is_active");

-- CreateIndex
CREATE INDEX "insurer_addon_is_deleted_idx" ON "insurer_addon"("is_deleted");

-- CreateIndex
CREATE UNIQUE INDEX "insurer_addon_g_insurer_id_g_addon_id_is_deleted_key" ON "insurer_addon"("g_insurer_id", "g_addon_id", "is_deleted");

-- CreateIndex
CREATE UNIQUE INDEX "insurer_addon_g_insurer_id_code_is_deleted_key" ON "insurer_addon"("g_insurer_id", "code", "is_deleted");

-- CreateIndex
CREATE UNIQUE INDEX "insurer_addon_g_insurer_id_name_is_deleted_key" ON "insurer_addon"("g_insurer_id", "name", "is_deleted");

-- CreateIndex
CREATE INDEX "insurer_addon_map_g_product_id_idx" ON "insurer_addon_map"("g_product_id");

-- CreateIndex
CREATE INDEX "insurer_addon_map_g_policy_type_id_idx" ON "insurer_addon_map"("g_policy_type_id");

-- CreateIndex
CREATE INDEX "insurer_addon_map_i_addon_id_idx" ON "insurer_addon_map"("i_addon_id");

-- CreateIndex
CREATE INDEX "insurer_addon_map_is_active_idx" ON "insurer_addon_map"("is_active");

-- CreateIndex
CREATE INDEX "insurer_addon_map_is_deleted_idx" ON "insurer_addon_map"("is_deleted");

-- CreateIndex
CREATE UNIQUE INDEX "insurer_addon_map_g_product_id_g_policy_type_id_i_addon_id__key" ON "insurer_addon_map"("g_product_id", "g_policy_type_id", "i_addon_id", "is_deleted");

-- CreateIndex
CREATE INDEX "insurer_bank_g_insurer_id_idx" ON "insurer_bank"("g_insurer_id");

-- CreateIndex
CREATE INDEX "insurer_bank_g_bank_id_idx" ON "insurer_bank"("g_bank_id");

-- CreateIndex
CREATE INDEX "insurer_bank_is_active_idx" ON "insurer_bank"("is_active");

-- CreateIndex
CREATE INDEX "insurer_bank_is_deleted_idx" ON "insurer_bank"("is_deleted");

-- CreateIndex
CREATE UNIQUE INDEX "insurer_bank_g_insurer_id_g_bank_id_is_deleted_key" ON "insurer_bank"("g_insurer_id", "g_bank_id", "is_deleted");

-- CreateIndex
CREATE UNIQUE INDEX "insurer_bank_g_insurer_id_code_is_deleted_key" ON "insurer_bank"("g_insurer_id", "code", "is_deleted");

-- CreateIndex
CREATE UNIQUE INDEX "insurer_bank_g_insurer_id_name_is_deleted_key" ON "insurer_bank"("g_insurer_id", "name", "is_deleted");

-- CreateIndex
CREATE INDEX "insurer_bank_branch_g_insurer_id_idx" ON "insurer_bank_branch"("g_insurer_id");

-- CreateIndex
CREATE INDEX "insurer_bank_branch_g_bank_branch_id_idx" ON "insurer_bank_branch"("g_bank_branch_id");

-- CreateIndex
CREATE INDEX "insurer_bank_branch_i_bank_id_idx" ON "insurer_bank_branch"("i_bank_id");

-- CreateIndex
CREATE INDEX "insurer_bank_branch_is_active_idx" ON "insurer_bank_branch"("is_active");

-- CreateIndex
CREATE INDEX "insurer_bank_branch_is_deleted_idx" ON "insurer_bank_branch"("is_deleted");

-- CreateIndex
CREATE UNIQUE INDEX "insurer_bank_branch_g_insurer_id_g_bank_branch_id_is_delete_key" ON "insurer_bank_branch"("g_insurer_id", "g_bank_branch_id", "is_deleted");

-- CreateIndex
CREATE UNIQUE INDEX "insurer_bank_branch_g_insurer_id_code_is_deleted_key" ON "insurer_bank_branch"("g_insurer_id", "code", "is_deleted");

-- CreateIndex
CREATE UNIQUE INDEX "insurer_bank_branch_g_insurer_id_name_is_deleted_key" ON "insurer_bank_branch"("g_insurer_id", "name", "is_deleted");

-- CreateIndex
CREATE UNIQUE INDEX "insurer_bank_branch_g_insurer_id_branch_code_is_deleted_key" ON "insurer_bank_branch"("g_insurer_id", "branch_code", "is_deleted");

-- CreateIndex
CREATE INDEX "insurer_body_style_g_insurer_id_idx" ON "insurer_body_style"("g_insurer_id");

-- CreateIndex
CREATE INDEX "insurer_body_style_i_body_type_id_idx" ON "insurer_body_style"("i_body_type_id");

-- CreateIndex
CREATE INDEX "insurer_body_style_m_body_style_id_idx" ON "insurer_body_style"("m_body_style_id");

-- CreateIndex
CREATE INDEX "insurer_body_style_is_active_idx" ON "insurer_body_style"("is_active");

-- CreateIndex
CREATE INDEX "insurer_body_style_is_deleted_idx" ON "insurer_body_style"("is_deleted");

-- CreateIndex
CREATE UNIQUE INDEX "insurer_body_style_g_insurer_id_m_body_style_id_is_deleted_key" ON "insurer_body_style"("g_insurer_id", "m_body_style_id", "is_deleted");

-- CreateIndex
CREATE UNIQUE INDEX "insurer_body_style_g_insurer_id_code_is_deleted_key" ON "insurer_body_style"("g_insurer_id", "code", "is_deleted");

-- CreateIndex
CREATE INDEX "insurer_body_type_is_active_idx" ON "insurer_body_type"("is_active");

-- CreateIndex
CREATE INDEX "insurer_body_type_is_deleted_idx" ON "insurer_body_type"("is_deleted");

-- CreateIndex
CREATE UNIQUE INDEX "insurer_body_type_g_insurer_id_m_body_type_id_is_deleted_key" ON "insurer_body_type"("g_insurer_id", "m_body_type_id", "is_deleted");

-- CreateIndex
CREATE UNIQUE INDEX "insurer_body_type_g_insurer_id_code_is_deleted_key" ON "insurer_body_type"("g_insurer_id", "code", "is_deleted");

-- CreateIndex
CREATE INDEX "insurer_city_g_insurer_id_idx" ON "insurer_city"("g_insurer_id");

-- CreateIndex
CREATE INDEX "insurer_city_i_district_id_idx" ON "insurer_city"("i_district_id");

-- CreateIndex
CREATE INDEX "insurer_city_is_active_idx" ON "insurer_city"("is_active");

-- CreateIndex
CREATE INDEX "insurer_city_is_deleted_idx" ON "insurer_city"("is_deleted");

-- CreateIndex
CREATE INDEX "insurer_city_g_city_id_idx" ON "insurer_city"("g_city_id");

-- CreateIndex
CREATE UNIQUE INDEX "insurer_city_g_insurer_id_g_city_id_is_deleted_key" ON "insurer_city"("g_insurer_id", "g_city_id", "is_deleted");

-- CreateIndex
CREATE UNIQUE INDEX "insurer_city_g_insurer_id_code_is_deleted_key" ON "insurer_city"("g_insurer_id", "code", "is_deleted");

-- CreateIndex
CREATE UNIQUE INDEX "insurer_city_g_insurer_id_i_district_id_name_is_deleted_key" ON "insurer_city"("g_insurer_id", "i_district_id", "name", "is_deleted");

-- CreateIndex
CREATE INDEX "insurer_country_g_insurer_id_idx" ON "insurer_country"("g_insurer_id");

-- CreateIndex
CREATE INDEX "insurer_country_g_country_id_idx" ON "insurer_country"("g_country_id");

-- CreateIndex
CREATE INDEX "insurer_country_is_active_idx" ON "insurer_country"("is_active");

-- CreateIndex
CREATE INDEX "insurer_country_is_deleted_idx" ON "insurer_country"("is_deleted");

-- CreateIndex
CREATE UNIQUE INDEX "insurer_country_g_insurer_id_g_country_id_is_deleted_key" ON "insurer_country"("g_insurer_id", "g_country_id", "is_deleted");

-- CreateIndex
CREATE UNIQUE INDEX "insurer_country_g_insurer_id_country_code_is_deleted_key" ON "insurer_country"("g_insurer_id", "country_code", "is_deleted");

-- CreateIndex
CREATE UNIQUE INDEX "insurer_country_g_insurer_id_code_is_deleted_key" ON "insurer_country"("g_insurer_id", "code", "is_deleted");

-- CreateIndex
CREATE INDEX "insurer_coverage_g_insurer_id_idx" ON "insurer_coverage"("g_insurer_id");

-- CreateIndex
CREATE INDEX "insurer_coverage_g_coverage_id_idx" ON "insurer_coverage"("g_coverage_id");

-- CreateIndex
CREATE INDEX "insurer_coverage_g_coverage_type_id_idx" ON "insurer_coverage"("g_coverage_type_id");

-- CreateIndex
CREATE INDEX "insurer_coverage_code_idx" ON "insurer_coverage"("code");

-- CreateIndex
CREATE INDEX "insurer_coverage_name_idx" ON "insurer_coverage"("name");

-- CreateIndex
CREATE INDEX "insurer_coverage_is_active_idx" ON "insurer_coverage"("is_active");

-- CreateIndex
CREATE INDEX "insurer_coverage_is_deleted_idx" ON "insurer_coverage"("is_deleted");

-- CreateIndex
CREATE UNIQUE INDEX "insurer_coverage_g_insurer_id_g_coverage_id_is_deleted_key" ON "insurer_coverage"("g_insurer_id", "g_coverage_id", "is_deleted");

-- CreateIndex
CREATE UNIQUE INDEX "insurer_coverage_g_insurer_id_code_is_deleted_key" ON "insurer_coverage"("g_insurer_id", "code", "is_deleted");

-- CreateIndex
CREATE UNIQUE INDEX "insurer_coverage_g_insurer_id_name_g_coverage_type_id_is_de_key" ON "insurer_coverage"("g_insurer_id", "name", "g_coverage_type_id", "is_deleted");

-- CreateIndex
CREATE INDEX "insurer_coverage_map_g_product_id_idx" ON "insurer_coverage_map"("g_product_id");

-- CreateIndex
CREATE INDEX "insurer_coverage_map_g_policy_type_id_idx" ON "insurer_coverage_map"("g_policy_type_id");

-- CreateIndex
CREATE INDEX "insurer_coverage_map_i_coverage_id_idx" ON "insurer_coverage_map"("i_coverage_id");

-- CreateIndex
CREATE INDEX "insurer_coverage_map_is_active_idx" ON "insurer_coverage_map"("is_active");

-- CreateIndex
CREATE INDEX "insurer_coverage_map_is_deleted_idx" ON "insurer_coverage_map"("is_deleted");

-- CreateIndex
CREATE UNIQUE INDEX "insurer_coverage_map_g_product_id_g_policy_type_id_i_covera_key" ON "insurer_coverage_map"("g_product_id", "g_policy_type_id", "i_coverage_id", "is_deleted");

-- CreateIndex
CREATE INDEX "insurer_discount_g_insurer_id_idx" ON "insurer_discount"("g_insurer_id");

-- CreateIndex
CREATE INDEX "insurer_discount_g_discount_id_idx" ON "insurer_discount"("g_discount_id");

-- CreateIndex
CREATE INDEX "insurer_discount_code_idx" ON "insurer_discount"("code");

-- CreateIndex
CREATE INDEX "insurer_discount_name_idx" ON "insurer_discount"("name");

-- CreateIndex
CREATE INDEX "insurer_discount_is_active_idx" ON "insurer_discount"("is_active");

-- CreateIndex
CREATE INDEX "insurer_discount_is_deleted_idx" ON "insurer_discount"("is_deleted");

-- CreateIndex
CREATE UNIQUE INDEX "insurer_discount_g_insurer_id_g_discount_id_is_deleted_key" ON "insurer_discount"("g_insurer_id", "g_discount_id", "is_deleted");

-- CreateIndex
CREATE UNIQUE INDEX "insurer_discount_g_insurer_id_code_is_deleted_key" ON "insurer_discount"("g_insurer_id", "code", "is_deleted");

-- CreateIndex
CREATE UNIQUE INDEX "insurer_discount_g_insurer_id_name_is_deleted_key" ON "insurer_discount"("g_insurer_id", "name", "is_deleted");

-- CreateIndex
CREATE INDEX "insurer_discount_map_g_product_id_idx" ON "insurer_discount_map"("g_product_id");

-- CreateIndex
CREATE INDEX "insurer_discount_map_g_policy_type_id_idx" ON "insurer_discount_map"("g_policy_type_id");

-- CreateIndex
CREATE INDEX "insurer_discount_map_insurer_discount_id_idx" ON "insurer_discount_map"("insurer_discount_id");

-- CreateIndex
CREATE INDEX "insurer_discount_map_is_active_idx" ON "insurer_discount_map"("is_active");

-- CreateIndex
CREATE INDEX "insurer_discount_map_is_deleted_idx" ON "insurer_discount_map"("is_deleted");

-- CreateIndex
CREATE UNIQUE INDEX "insurer_discount_map_g_product_id_g_policy_type_id_insurer__key" ON "insurer_discount_map"("g_product_id", "g_policy_type_id", "insurer_discount_id", "is_deleted");

-- CreateIndex
CREATE INDEX "insurer_district_g_insurer_id_idx" ON "insurer_district"("g_insurer_id");

-- CreateIndex
CREATE INDEX "insurer_district_i_state_id_idx" ON "insurer_district"("i_state_id");

-- CreateIndex
CREATE INDEX "insurer_district_g_district_id_idx" ON "insurer_district"("g_district_id");

-- CreateIndex
CREATE INDEX "insurer_district_is_active_idx" ON "insurer_district"("is_active");

-- CreateIndex
CREATE INDEX "insurer_district_is_deleted_idx" ON "insurer_district"("is_deleted");

-- CreateIndex
CREATE UNIQUE INDEX "insurer_district_g_insurer_id_g_district_id_is_deleted_key" ON "insurer_district"("g_insurer_id", "g_district_id", "is_deleted");

-- CreateIndex
CREATE UNIQUE INDEX "insurer_district_g_insurer_id_code_is_deleted_key" ON "insurer_district"("g_insurer_id", "code", "is_deleted");

-- CreateIndex
CREATE UNIQUE INDEX "insurer_district_g_insurer_id_i_state_id_name_is_deleted_key" ON "insurer_district"("g_insurer_id", "i_state_id", "name", "is_deleted");

-- CreateIndex
CREATE INDEX "insurer_financer_g_insurer_id_idx" ON "insurer_financer"("g_insurer_id");

-- CreateIndex
CREATE INDEX "insurer_financer_g_financer_id_idx" ON "insurer_financer"("g_financer_id");

-- CreateIndex
CREATE INDEX "insurer_financer_is_active_idx" ON "insurer_financer"("is_active");

-- CreateIndex
CREATE INDEX "insurer_financer_is_deleted_idx" ON "insurer_financer"("is_deleted");

-- CreateIndex
CREATE UNIQUE INDEX "insurer_financer_g_insurer_id_g_financer_id_is_deleted_key" ON "insurer_financer"("g_insurer_id", "g_financer_id", "is_deleted");

-- CreateIndex
CREATE UNIQUE INDEX "insurer_financer_g_insurer_id_code_is_deleted_key" ON "insurer_financer"("g_insurer_id", "code", "is_deleted");

-- CreateIndex
CREATE UNIQUE INDEX "insurer_financer_g_insurer_id_name_is_deleted_key" ON "insurer_financer"("g_insurer_id", "name", "is_deleted");

-- CreateIndex
CREATE INDEX "insurer_key_value_category_g_insurer_id_idx" ON "insurer_key_value_category"("g_insurer_id");

-- CreateIndex
CREATE INDEX "insurer_key_value_category_is_active_idx" ON "insurer_key_value_category"("is_active");

-- CreateIndex
CREATE INDEX "insurer_key_value_category_is_deleted_idx" ON "insurer_key_value_category"("is_deleted");

-- CreateIndex
CREATE UNIQUE INDEX "insurer_key_value_category_g_insurer_id_category_name_is_de_key" ON "insurer_key_value_category"("g_insurer_id", "category_name", "is_deleted");

-- CreateIndex
CREATE INDEX "insurer_key_value_store_g_insurer_id_idx" ON "insurer_key_value_store"("g_insurer_id");

-- CreateIndex
CREATE INDEX "insurer_key_value_store_category_id_idx" ON "insurer_key_value_store"("category_id");

-- CreateIndex
CREATE INDEX "insurer_key_value_store_base_kvs_id_idx" ON "insurer_key_value_store"("base_kvs_id");

-- CreateIndex
CREATE INDEX "insurer_key_value_store_parent_key_id_idx" ON "insurer_key_value_store"("parent_key_id");

-- CreateIndex
CREATE INDEX "insurer_key_value_store_is_active_idx" ON "insurer_key_value_store"("is_active");

-- CreateIndex
CREATE INDEX "insurer_key_value_store_is_deleted_idx" ON "insurer_key_value_store"("is_deleted");

-- CreateIndex
CREATE UNIQUE INDEX "insurer_key_value_store_g_insurer_id_category_id_code_is_de_key" ON "insurer_key_value_store"("g_insurer_id", "category_id", "code", "is_deleted");

-- CreateIndex
CREATE UNIQUE INDEX "insurer_key_value_store_g_insurer_id_category_id_key_name_i_key" ON "insurer_key_value_store"("g_insurer_id", "category_id", "key_name", "is_deleted");

-- CreateIndex
CREATE UNIQUE INDEX "insurer_key_value_store_g_insurer_id_base_kvs_id_is_deleted_key" ON "insurer_key_value_store"("g_insurer_id", "base_kvs_id", "is_deleted");

-- CreateIndex
CREATE INDEX "insurer_make_g_insurer_id_idx" ON "insurer_make"("g_insurer_id");

-- CreateIndex
CREATE INDEX "insurer_make_m_make_id_idx" ON "insurer_make"("m_make_id");

-- CreateIndex
CREATE INDEX "insurer_make_is_active_idx" ON "insurer_make"("is_active");

-- CreateIndex
CREATE INDEX "insurer_make_is_deleted_idx" ON "insurer_make"("is_deleted");

-- CreateIndex
CREATE INDEX "insurer_make_name_idx" ON "insurer_make"("name");

-- CreateIndex
CREATE UNIQUE INDEX "insurer_make_g_insurer_id_m_make_id_is_deleted_key" ON "insurer_make"("g_insurer_id", "m_make_id", "is_deleted");

-- CreateIndex
CREATE UNIQUE INDEX "insurer_make_g_insurer_id_code_is_deleted_key" ON "insurer_make"("g_insurer_id", "code", "is_deleted");

-- CreateIndex
CREATE INDEX "insurer_model_g_insurer_id_idx" ON "insurer_model"("g_insurer_id");

-- CreateIndex
CREATE INDEX "insurer_model_i_make_id_idx" ON "insurer_model"("i_make_id");

-- CreateIndex
CREATE INDEX "insurer_model_m_model_id_idx" ON "insurer_model"("m_model_id");

-- CreateIndex
CREATE INDEX "insurer_model_is_active_idx" ON "insurer_model"("is_active");

-- CreateIndex
CREATE INDEX "insurer_model_is_deleted_idx" ON "insurer_model"("is_deleted");

-- CreateIndex
CREATE UNIQUE INDEX "insurer_model_g_insurer_id_m_model_id_is_deleted_key" ON "insurer_model"("g_insurer_id", "m_model_id", "is_deleted");

-- CreateIndex
CREATE UNIQUE INDEX "insurer_model_g_insurer_id_code_is_deleted_key" ON "insurer_model"("g_insurer_id", "code", "is_deleted");

-- CreateIndex
CREATE INDEX "insurer_pincode_g_insurer_id_idx" ON "insurer_pincode"("g_insurer_id");

-- CreateIndex
CREATE INDEX "insurer_pincode_g_pincode_id_idx" ON "insurer_pincode"("g_pincode_id");

-- CreateIndex
CREATE INDEX "insurer_pincode_i_city_id_idx" ON "insurer_pincode"("i_city_id");

-- CreateIndex
CREATE INDEX "insurer_pincode_pin_code_idx" ON "insurer_pincode"("pin_code");

-- CreateIndex
CREATE INDEX "insurer_pincode_is_active_idx" ON "insurer_pincode"("is_active");

-- CreateIndex
CREATE INDEX "insurer_pincode_is_deleted_idx" ON "insurer_pincode"("is_deleted");

-- CreateIndex
CREATE UNIQUE INDEX "insurer_pincode_g_insurer_id_g_pincode_id_is_deleted_key" ON "insurer_pincode"("g_insurer_id", "g_pincode_id", "is_deleted");

-- CreateIndex
CREATE UNIQUE INDEX "insurer_pincode_g_insurer_id_code_is_deleted_key" ON "insurer_pincode"("g_insurer_id", "code", "is_deleted");

-- CreateIndex
CREATE UNIQUE INDEX "insurer_pincode_g_insurer_id_pin_code_is_deleted_key" ON "insurer_pincode"("g_insurer_id", "pin_code", "is_deleted");

-- CreateIndex
CREATE INDEX "insurer_previous_insurer_g_insurer_id_idx" ON "insurer_previous_insurer"("g_insurer_id");

-- CreateIndex
CREATE INDEX "insurer_previous_insurer_g_prev_ins_id_idx" ON "insurer_previous_insurer"("g_prev_ins_id");

-- CreateIndex
CREATE INDEX "insurer_previous_insurer_business_type_idx" ON "insurer_previous_insurer"("business_type");

-- CreateIndex
CREATE INDEX "insurer_previous_insurer_is_active_idx" ON "insurer_previous_insurer"("is_active");

-- CreateIndex
CREATE INDEX "insurer_previous_insurer_is_deleted_idx" ON "insurer_previous_insurer"("is_deleted");

-- CreateIndex
CREATE UNIQUE INDEX "insurer_previous_insurer_g_insurer_id_g_prev_ins_id_is_dele_key" ON "insurer_previous_insurer"("g_insurer_id", "g_prev_ins_id", "is_deleted");

-- CreateIndex
CREATE UNIQUE INDEX "insurer_previous_insurer_g_insurer_id_code_is_deleted_key" ON "insurer_previous_insurer"("g_insurer_id", "code", "is_deleted");

-- CreateIndex
CREATE UNIQUE INDEX "insurer_previous_insurer_g_insurer_id_prev_insurer_name_bus_key" ON "insurer_previous_insurer"("g_insurer_id", "prev_insurer_name", "business_type", "is_deleted");

-- CreateIndex
CREATE INDEX "insurer_rto_g_insurer_id_idx" ON "insurer_rto"("g_insurer_id");

-- CreateIndex
CREATE INDEX "insurer_rto_m_rto_id_idx" ON "insurer_rto"("m_rto_id");

-- CreateIndex
CREATE INDEX "insurer_rto_i_city_id_idx" ON "insurer_rto"("i_city_id");

-- CreateIndex
CREATE INDEX "insurer_rto_i_rto_region_id_idx" ON "insurer_rto"("i_rto_region_id");

-- CreateIndex
CREATE INDEX "insurer_rto_i_rto_zone_id_idx" ON "insurer_rto"("i_rto_zone_id");

-- CreateIndex
CREATE INDEX "insurer_rto_is_active_idx" ON "insurer_rto"("is_active");

-- CreateIndex
CREATE INDEX "insurer_rto_is_deleted_idx" ON "insurer_rto"("is_deleted");

-- CreateIndex
CREATE UNIQUE INDEX "insurer_rto_g_insurer_id_m_rto_id_is_deleted_key" ON "insurer_rto"("g_insurer_id", "m_rto_id", "is_deleted");

-- CreateIndex
CREATE UNIQUE INDEX "insurer_rto_g_insurer_id_rto_code_is_deleted_key" ON "insurer_rto"("g_insurer_id", "rto_code", "is_deleted");

-- CreateIndex
CREATE UNIQUE INDEX "insurer_rto_g_insurer_id_code_is_deleted_key" ON "insurer_rto"("g_insurer_id", "code", "is_deleted");

-- CreateIndex
CREATE UNIQUE INDEX "insurer_rto_g_insurer_id_rto_name_is_deleted_key" ON "insurer_rto"("g_insurer_id", "rto_name", "is_deleted");

-- CreateIndex
CREATE INDEX "insurer_state_g_insurer_id_idx" ON "insurer_state"("g_insurer_id");

-- CreateIndex
CREATE INDEX "insurer_state_i_country_id_idx" ON "insurer_state"("i_country_id");

-- CreateIndex
CREATE INDEX "insurer_state_g_state_id_idx" ON "insurer_state"("g_state_id");

-- CreateIndex
CREATE INDEX "insurer_state_is_active_idx" ON "insurer_state"("is_active");

-- CreateIndex
CREATE INDEX "insurer_state_is_deleted_idx" ON "insurer_state"("is_deleted");

-- CreateIndex
CREATE UNIQUE INDEX "insurer_state_g_insurer_id_g_state_id_is_deleted_key" ON "insurer_state"("g_insurer_id", "g_state_id", "is_deleted");

-- CreateIndex
CREATE UNIQUE INDEX "insurer_state_g_insurer_id_code_is_deleted_key" ON "insurer_state"("g_insurer_id", "code", "is_deleted");

-- CreateIndex
CREATE UNIQUE INDEX "insurer_state_g_insurer_id_state_code_is_deleted_key" ON "insurer_state"("g_insurer_id", "state_code", "is_deleted");

-- CreateIndex
CREATE INDEX "motor_category_relation_is_active_idx" ON "motor_category_relation"("is_active");

-- CreateIndex
CREATE INDEX "motor_category_relation_is_deleted_idx" ON "motor_category_relation"("is_deleted");

-- CreateIndex
CREATE UNIQUE INDEX "motor_category_relation_child_category_id_parent_category_i_key" ON "motor_category_relation"("child_category_id", "parent_category_id", "is_deleted");

-- AddForeignKey
ALTER TABLE "insurer_body_style" ADD CONSTRAINT "insurer_body_style_i_body_type_id_fkey" FOREIGN KEY ("i_body_type_id") REFERENCES "insurer_body_type"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "insurer_model" ADD CONSTRAINT "insurer_model_i_make_id_fkey" FOREIGN KEY ("i_make_id") REFERENCES "insurer_make"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "insurer_variant" ADD CONSTRAINT "insurer_variant_i_model_id_fkey" FOREIGN KEY ("i_model_id") REFERENCES "insurer_model"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "insurer_variant" ADD CONSTRAINT "insurer_variant_i_body_type_id_fkey" FOREIGN KEY ("i_body_type_id") REFERENCES "insurer_body_type"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "insurer_variant" ADD CONSTRAINT "insurer_variant_i_body_style_id_fkey" FOREIGN KEY ("i_body_style_id") REFERENCES "insurer_body_style"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "insurer_variant" ADD CONSTRAINT "insurer_variant_i_fuel_type_id_fkey" FOREIGN KEY ("i_fuel_type_id") REFERENCES "insurer_key_value_store"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "insurer_state" ADD CONSTRAINT "insurer_state_i_country_id_fkey" FOREIGN KEY ("i_country_id") REFERENCES "insurer_country"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "insurer_district" ADD CONSTRAINT "insurer_district_i_state_id_fkey" FOREIGN KEY ("i_state_id") REFERENCES "insurer_state"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "insurer_city" ADD CONSTRAINT "insurer_city_i_district_id_fkey" FOREIGN KEY ("i_district_id") REFERENCES "insurer_district"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "insurer_pincode" ADD CONSTRAINT "insurer_pincode_i_city_id_fkey" FOREIGN KEY ("i_city_id") REFERENCES "insurer_city"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "insurer_rto" ADD CONSTRAINT "insurer_rto_i_city_id_fkey" FOREIGN KEY ("i_city_id") REFERENCES "insurer_city"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "insurer_rto" ADD CONSTRAINT "insurer_rto_i_rto_region_id_fkey" FOREIGN KEY ("i_rto_region_id") REFERENCES "insurer_key_value_store"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "insurer_rto" ADD CONSTRAINT "insurer_rto_i_rto_zone_id_fkey" FOREIGN KEY ("i_rto_zone_id") REFERENCES "insurer_key_value_store"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "insurer_bank_branch" ADD CONSTRAINT "insurer_bank_branch_i_bank_id_fkey" FOREIGN KEY ("i_bank_id") REFERENCES "insurer_bank"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "insurer_addon_map" ADD CONSTRAINT "insurer_addon_map_i_addon_id_fkey" FOREIGN KEY ("i_addon_id") REFERENCES "insurer_addon"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "insurer_coverage_map" ADD CONSTRAINT "insurer_coverage_map_i_coverage_id_fkey" FOREIGN KEY ("i_coverage_id") REFERENCES "insurer_coverage"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
