-- ======================================================
--  Partial Unique Index Migration
--  Project: Motor Insurance Master
--  Purpose: Enforce uniqueness only on non-deleted records
--  Date: 2025-11-10
-- ======================================================

-- InsurerBodyType
DROP INDEX IF EXISTS insurer_body_type_ginsurerid_mbodytypeid_isdeleted_key;
DROP INDEX IF EXISTS insurer_body_type_ginsurerid_code_isdeleted_key;
CREATE UNIQUE INDEX insurer_body_type_make_unique
ON insurer_body_type (g_insurer_id, m_body_type_id)
WHERE is_deleted = false;
CREATE UNIQUE INDEX insurer_body_type_code_unique
ON insurer_body_type (g_insurer_id, code)
WHERE is_deleted = false;

-- InsurerBodyStyle
DROP INDEX IF EXISTS insurer_body_style_ginsurerid_mbode_styleid_isdeleted_key;
DROP INDEX IF EXISTS insurer_body_style_ginsurerid_code_isdeleted_key;
CREATE UNIQUE INDEX insurer_body_style_mstyle_unique
ON insurer_body_style (g_insurer_id, m_body_style_id)
WHERE is_deleted = false;
CREATE UNIQUE INDEX insurer_body_style_code_unique
ON insurer_body_style (g_insurer_id, code)
WHERE is_deleted = false;

-- InsurerMake
DROP INDEX IF EXISTS insurer_make_ginsurerid_mmakeid_isdeleted_key;
DROP INDEX IF EXISTS insurer_make_ginsurerid_code_isdeleted_key;
CREATE UNIQUE INDEX insurer_make_make_unique
ON insurer_make (g_insurer_id, m_make_id)
WHERE is_deleted = false;
CREATE UNIQUE INDEX insurer_make_code_unique
ON insurer_make (g_insurer_id, code)
WHERE is_deleted = false;

-- InsurerModel
DROP INDEX IF EXISTS insurer_model_ginsurerid_mmodelid_isdeleted_key;
DROP INDEX IF EXISTS insurer_model_ginsurerid_code_isdeleted_key;
CREATE UNIQUE INDEX insurer_model_model_unique
ON insurer_model (g_insurer_id, m_model_id)
WHERE is_deleted = false;
CREATE UNIQUE INDEX insurer_model_code_unique
ON insurer_model (g_insurer_id, code)
WHERE is_deleted = false;

-- InsurerVariant
DROP INDEX IF EXISTS insurer_variant_ginsurerid_mvariantid_isdeleted_key;
DROP INDEX IF EXISTS insurer_variant_ginsurerid_code_isdeleted_key;
CREATE UNIQUE INDEX insurer_variant_variant_unique
ON insurer_variant (g_insurer_id, m_variant_id)
WHERE is_deleted = false;
CREATE UNIQUE INDEX insurer_variant_code_unique
ON insurer_variant (g_insurer_id, code)
WHERE is_deleted = false;

-- InsurerCountry
DROP INDEX IF EXISTS insurer_country_ginsurerid_gcountryid_isdeleted_key;
DROP INDEX IF EXISTS insurer_country_ginsurerid_countrycode_isdeleted_key;
DROP INDEX IF EXISTS insurer_country_ginsurerid_code_isdeleted_key;
CREATE UNIQUE INDEX insurer_country_country_unique
ON insurer_country (g_insurer_id, g_country_id)
WHERE is_deleted = false;
CREATE UNIQUE INDEX insurer_country_countrycode_unique
ON insurer_country (g_insurer_id, country_code)
WHERE is_deleted = false;
CREATE UNIQUE INDEX insurer_country_code_unique
ON insurer_country (g_insurer_id, code)
WHERE is_deleted = false;

-- InsurerState
DROP INDEX IF EXISTS insurer_state_ginsurerid_gstateid_isdeleted_key;
DROP INDEX IF EXISTS insurer_state_ginsurerid_code_isdeleted_key;
DROP INDEX IF EXISTS insurer_state_ginsurerid_statecode_isdeleted_key;
CREATE UNIQUE INDEX insurer_state_state_unique
ON insurer_state (g_insurer_id, g_state_id)
WHERE is_deleted = false;
CREATE UNIQUE INDEX insurer_state_code_unique
ON insurer_state (g_insurer_id, code)
WHERE is_deleted = false;
CREATE UNIQUE INDEX insurer_state_statecode_unique
ON insurer_state (g_insurer_id, state_code)
WHERE is_deleted = false;

-- InsurerDistrict
DROP INDEX IF EXISTS insurer_district_ginsurerid_gdistrictid_isdeleted_key;
DROP INDEX IF EXISTS insurer_district_ginsurerid_code_isdeleted_key;
DROP INDEX IF EXISTS insurer_district_ginsurerid_istateid_name_isdeleted_key;
CREATE UNIQUE INDEX insurer_district_district_unique
ON insurer_district (g_insurer_id, g_district_id)
WHERE is_deleted = false;
CREATE UNIQUE INDEX insurer_district_code_unique
ON insurer_district (g_insurer_id, code)
WHERE is_deleted = false;
CREATE UNIQUE INDEX insurer_district_name_unique
ON insurer_district (g_insurer_id, i_state_id, name)
WHERE is_deleted = false;

-- InsurerCity
DROP INDEX IF EXISTS insurer_city_ginsurerid_gcityid_isdeleted_key;
DROP INDEX IF EXISTS insurer_city_ginsurerid_code_isdeleted_key;
DROP INDEX IF EXISTS insurer_city_ginsurerid_idistrictid_name_isdeleted_key;
CREATE UNIQUE INDEX insurer_city_city_unique
ON insurer_city (g_insurer_id, g_city_id)
WHERE is_deleted = false;
CREATE UNIQUE INDEX insurer_city_code_unique
ON insurer_city (g_insurer_id, code)
WHERE is_deleted = false;
CREATE UNIQUE INDEX insurer_city_name_unique
ON insurer_city (g_insurer_id, i_district_id, name)
WHERE is_deleted = false;

-- InsurerPinCode
DROP INDEX IF EXISTS insurer_pincode_ginsurerid_gpincodeid_isdeleted_key;
DROP INDEX IF EXISTS insurer_pincode_ginsurerid_code_isdeleted_key;
DROP INDEX IF EXISTS insurer_pincode_ginsurerid_pincode_isdeleted_key;
CREATE UNIQUE INDEX insurer_pincode_pin_unique
ON insurer_pincode (g_insurer_id, g_pincode_id)
WHERE is_deleted = false;
CREATE UNIQUE INDEX insurer_pincode_code_unique
ON insurer_pincode (g_insurer_id, code)
WHERE is_deleted = false;
CREATE UNIQUE INDEX insurer_pincode_pincode_unique
ON insurer_pincode (g_insurer_id, pin_code)
WHERE is_deleted = false;

-- InsurerRto
DROP INDEX IF EXISTS insurer_rto_ginsurerid_mrtoid_isdeleted_key;
DROP INDEX IF EXISTS insurer_rto_ginsurerid_rtocode_isdeleted_key;
DROP INDEX IF EXISTS insurer_rto_ginsurerid_code_isdeleted_key;
DROP INDEX IF EXISTS insurer_rto_ginsurerid_rtoname_isdeleted_key;
CREATE UNIQUE INDEX insurer_rto_rtoid_unique
ON insurer_rto (g_insurer_id, m_rto_id)
WHERE is_deleted = false;
CREATE UNIQUE INDEX insurer_rto_rtocode_unique
ON insurer_rto (g_insurer_id, rto_code)
WHERE is_deleted = false;
CREATE UNIQUE INDEX insurer_rto_code_unique
ON insurer_rto (g_insurer_id, code)
WHERE is_deleted = false;
CREATE UNIQUE INDEX insurer_rto_rtoname_unique
ON insurer_rto (g_insurer_id, rto_name)
WHERE is_deleted = false;

-- InsurerBank
DROP INDEX IF EXISTS insurer_bank_ginsurerid_gbankid_isdeleted_key;
DROP INDEX IF EXISTS insurer_bank_ginsurerid_code_isdeleted_key;
DROP INDEX IF EXISTS insurer_bank_ginsurerid_name_isdeleted_key;
CREATE UNIQUE INDEX insurer_bank_bank_unique
ON insurer_bank (g_insurer_id, g_bank_id)
WHERE is_deleted = false;
CREATE UNIQUE INDEX insurer_bank_code_unique
ON insurer_bank (g_insurer_id, code)
WHERE is_deleted = false;
CREATE UNIQUE INDEX insurer_bank_name_unique
ON insurer_bank (g_insurer_id, name)
WHERE is_deleted = false;

-- InsurerBankBranch
DROP INDEX IF EXISTS insurer_bank_branch_ginsurerid_gbankbranchid_isdeleted_key;
DROP INDEX IF EXISTS insurer_bank_branch_ginsurerid_code_isdeleted_key;
DROP INDEX IF EXISTS insurer_bank_branch_ginsurerid_name_isdeleted_key;
DROP INDEX IF EXISTS insurer_bank_branch_ginsurerid_branchcode_isdeleted_key;
CREATE UNIQUE INDEX insurer_bank_branch_branchid_unique
ON insurer_bank_branch (g_insurer_id, g_bank_branch_id)
WHERE is_deleted = false;
CREATE UNIQUE INDEX insurer_bank_branch_code_unique
ON insurer_bank_branch (g_insurer_id, code)
WHERE is_deleted = false;
CREATE UNIQUE INDEX insurer_bank_branch_name_unique
ON insurer_bank_branch (g_insurer_id, name)
WHERE is_deleted = false;
CREATE UNIQUE INDEX insurer_bank_branch_branchcode_unique
ON insurer_bank_branch (g_insurer_id, branch_code)
WHERE is_deleted = false;

-- InsurerFinancer
DROP INDEX IF EXISTS insurer_financer_ginsurerid_gfinancerid_isdeleted_key;
DROP INDEX IF EXISTS insurer_financer_ginsurerid_code_isdeleted_key;
DROP INDEX IF EXISTS insurer_financer_ginsurerid_name_isdeleted_key;
CREATE UNIQUE INDEX insurer_financer_financer_unique
ON insurer_financer (g_insurer_id, g_financer_id)
WHERE is_deleted = false;
CREATE UNIQUE INDEX insurer_financer_code_unique
ON insurer_financer (g_insurer_id, code)
WHERE is_deleted = false;
CREATE UNIQUE INDEX insurer_financer_name_unique
ON insurer_financer (g_insurer_id, name)
WHERE is_deleted = false;

-- InsurerKeyValueCategory
DROP INDEX IF EXISTS insurer_key_value_category_ginsurerid_categoryname_code_isdeleted_key;
CREATE UNIQUE INDEX insurer_key_value_category_unique
ON insurer_key_value_category (g_insurer_id, category_name, code)
WHERE is_deleted = false;

-- InsurerKeyValueStore
DROP INDEX IF EXISTS insurer_key_value_store_ginsurerid_categoryid_code_parentkeyid_isdeleted_key;
DROP INDEX IF EXISTS insurer_key_value_store_ginsurerid_categoryid_keyname_isdeleted_key;
DROP INDEX IF EXISTS insurer_key_value_store_ginsurerid_basekvsid_isdeleted_key;
CREATE UNIQUE INDEX insurer_key_value_store_code_unique
ON insurer_key_value_store (g_insurer_id, category_id, code, parent_key_id)
WHERE is_deleted = false;
CREATE UNIQUE INDEX insurer_key_value_store_keyname_unique
ON insurer_key_value_store (g_insurer_id, category_id, key_name)
WHERE is_deleted = false;
CREATE UNIQUE INDEX insurer_key_value_store_basekvs_unique
ON insurer_key_value_store (g_insurer_id, base_kvs_id)
WHERE is_deleted = false;

-- InsurerCategoryRelation
DROP INDEX IF EXISTS motor_category_relation_childcategoryid_parentcategoryid_isdeleted_key;
CREATE UNIQUE INDEX insurer_category_relation_unique
ON motor_category_relation (child_category_id, parent_category_id)
WHERE is_deleted = false;

-- InsurerPreviousInsurer
DROP INDEX IF EXISTS insurer_previous_insurer_ginsurerid_gprevinsid_isdeleted_key;
DROP INDEX IF EXISTS insurer_previous_insurer_ginsurerid_code_isdeleted_key;
DROP INDEX IF EXISTS insurer_previous_insurer_ginsurerid_previnsurername_businesstype_isdeleted_key;
CREATE UNIQUE INDEX insurer_previnsurer_previns_unique
ON insurer_previous_insurer (g_insurer_id, g_prev_ins_id)
WHERE is_deleted = false;
CREATE UNIQUE INDEX insurer_previnsurer_code_unique
ON insurer_previous_insurer (g_insurer_id, code)
WHERE is_deleted = false;
CREATE UNIQUE INDEX insurer_previnsurer_name_type_unique
ON insurer_previous_insurer (g_insurer_id, prev_insurer_name, business_type)
WHERE is_deleted = false;

-- InsurerAddon
DROP INDEX IF EXISTS insurer_addon_ginsurerid_gaddonid_isdeleted_key;
DROP INDEX IF EXISTS insurer_addon_ginsurerid_code_isdeleted_key;
DROP INDEX IF EXISTS insurer_addon_ginsurerid_name_isdeleted_key;
CREATE UNIQUE INDEX insurer_addon_addon_unique
ON insurer_addon (g_insurer_id, g_addon_id)
WHERE is_deleted = false;
CREATE UNIQUE INDEX insurer_addon_code_unique
ON insurer_addon (g_insurer_id, code)
WHERE is_deleted = false;
CREATE UNIQUE INDEX insurer_addon_name_unique
ON insurer_addon (g_insurer_id, name)
WHERE is_deleted = false;

-- InsurerCoverage
DROP INDEX IF EXISTS insurer_coverage_ginsurerid_gcoverageid_isdeleted_key;
DROP INDEX IF EXISTS insurer_coverage_ginsurerid_code_isdeleted_key;
DROP INDEX IF EXISTS insurer_coverage_ginsurerid_name_gcoveragetypeid_isdeleted_key;
CREATE UNIQUE INDEX insurer_coverage_coverage_unique
ON insurer_coverage (g_insurer_id, g_coverage_id)
WHERE is_deleted = false;
CREATE UNIQUE INDEX insurer_coverage_code_unique
ON insurer_coverage (g_insurer_id, code)
WHERE is_deleted = false;
CREATE UNIQUE INDEX insurer_coverage_name_unique
ON insurer_coverage (g_insurer_id, name, g_coverage_type_id)
WHERE is_deleted = false;

-- InsurerDiscount
DROP INDEX IF EXISTS insurer_discount_ginsurerid_gdiscountid_isdeleted_key;
DROP INDEX IF EXISTS insurer_discount_ginsurerid_code_isdeleted_key;
DROP INDEX IF EXISTS insurer_discount_ginsurerid_name_isdeleted_key;
CREATE UNIQUE INDEX insurer_discount_discount_unique
ON insurer_discount (g_insurer_id, g_discount_id)
WHERE is_deleted = false;
CREATE UNIQUE INDEX insurer_discount_code_unique
ON insurer_discount (g_insurer_id, code)
WHERE is_deleted = false;
CREATE UNIQUE INDEX insurer_discount_name_unique
ON insurer_discount (g_insurer_id, name)
WHERE is_deleted = false;

-- Mappings
DROP INDEX IF EXISTS insurer_addon_map_gproductid_gpolicytypeid_iaddonid_isdeleted_key;
CREATE UNIQUE INDEX insurer_addon_map_unique
ON insurer_addon_map (g_product_id, g_policy_type_id, i_addon_id)
WHERE is_deleted = false;

DROP INDEX IF EXISTS insurer_coverage_map_gproductid_gpolicytypeid_icoverageid_isdeleted_key;
CREATE UNIQUE INDEX insurer_coverage_map_unique
ON insurer_coverage_map (g_product_id, g_policy_type_id, i_coverage_id)
WHERE is_deleted = false;

DROP INDEX IF EXISTS insurer_discount_map_gproductid_gpolicytypeid_idiscountid_isdeleted_key;
CREATE UNIQUE INDEX insurer_discount_map_unique
ON insurer_discount_map (g_product_id, g_policy_type_id, i_discount_id)
WHERE is_deleted = false;