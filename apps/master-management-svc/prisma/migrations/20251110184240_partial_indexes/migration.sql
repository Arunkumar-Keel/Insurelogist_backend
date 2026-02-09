-- ===========================================
--  Partial Unique Index Migration
--  Project: Master Management Service
--  Purpose: Enforce uniqueness only on non-deleted records
--  Date: 2025-11-10
-- ===========================================

-- GeneralCountry
DROP INDEX IF EXISTS general_country_name_code_isdeleted_key;
CREATE UNIQUE INDEX general_country_name_code_unique
ON general_country ("name", code)
WHERE is_deleted = false;

-- GeneralState
DROP INDEX IF EXISTS general_state_countryid_name_code_isdeleted_key;
CREATE UNIQUE INDEX general_state_country_name_code_unique
ON general_state (country_id, "name", code)
WHERE is_deleted = false;

-- GeneralDistrict
DROP INDEX IF EXISTS general_district_stateid_name_isdeleted_key;
CREATE UNIQUE INDEX general_district_state_name_unique
ON general_district (state_id, "name")
WHERE is_deleted = false;

-- GeneralCity
DROP INDEX IF EXISTS general_city_districtid_name_isdeleted_key;
CREATE UNIQUE INDEX general_city_district_name_unique
ON general_city (district_id, "name")
WHERE is_deleted = false;

-- GeneralPincode
DROP INDEX IF EXISTS general_pincode_pincode_isdeleted_key;
CREATE UNIQUE INDEX general_pincode_unique
ON general_pincode (pincode)
WHERE is_deleted = false;

-- GeneralEntityType
DROP INDEX IF EXISTS general_entity_type_name_isdeleted_key;
CREATE UNIQUE INDEX general_entity_type_name_unique
ON general_entity_type ("name")
WHERE is_deleted = false;

-- GeneralBank
DROP INDEX IF EXISTS general_bank_name_isdeleted_key;
CREATE UNIQUE INDEX general_bank_name_unique
ON general_bank ("name")
WHERE is_deleted = false;

-- GeneralBankBranch
DROP INDEX IF EXISTS general_bank_branch_bankid_name_code_isdeleted_key;
CREATE UNIQUE INDEX general_bank_branch_name_code_unique
ON general_bank_branch (bank_id, "name", code)
WHERE is_deleted = false;

-- GeneralKeyValueCategory
DROP INDEX IF EXISTS general_key_value_category_categoryname_code_isdeleted_key;
CREATE UNIQUE INDEX general_key_value_category_unique
ON general_key_value_category (category_name, code)
WHERE is_deleted = false;

-- GeneralKeyValueStore
DROP INDEX IF EXISTS general_key_value_store_categoryid_keyname_parentkeyid_isdeleted_key;
CREATE UNIQUE INDEX general_key_value_store_unique
ON general_key_value_store (category_id, key_name, parent_key_id)
WHERE is_deleted = false;

-- GeneralInsurer
DROP INDEX IF EXISTS general_insurer_companyname_companycode_isdeleted_key;
CREATE UNIQUE INDEX general_insurer_name_code_unique
ON general_insurer (company_name, company_code)
WHERE is_deleted = false;

-- GeneralFinancerList
DROP INDEX IF EXISTS general_financer_list_name_isdeleted_key;
CREATE UNIQUE INDEX general_financer_list_name_unique
ON general_financer_list ("name")
WHERE is_deleted = false;

-- GeneralAddon
DROP INDEX IF EXISTS general_addon_name_isdeleted_key;
CREATE UNIQUE INDEX general_addon_name_unique
ON general_addon ("name")
WHERE is_deleted = false;

-- GeneralCoverage
DROP INDEX IF EXISTS general_coverage_name_coveragetypeid_isdeleted_key;
CREATE UNIQUE INDEX general_coverage_name_type_unique
ON general_coverage ("name", coverage_type_id)
WHERE is_deleted = false;

-- GeneralDiscount
DROP INDEX IF EXISTS general_discount_name_isdeleted_key;
CREATE UNIQUE INDEX general_discount_name_unique
ON general_discount ("name")
WHERE is_deleted = false;

-- GeneralProductCoverageMap
DROP INDEX IF EXISTS general_product_coverage_map_productid_coverageid_policytypeid_isdeleted_key;
CREATE UNIQUE INDEX general_product_coverage_map_unique
ON general_product_coverage_map (product_id, coverage_id, policy_type_id)
WHERE is_deleted = false;

-- GeneralProductAddonMap
DROP INDEX IF EXISTS general_product_addon_map_productid_addonid_policytypeid_isdeleted_key;
CREATE UNIQUE INDEX general_product_addon_map_unique
ON general_product_addon_map (product_id, addon_id, policy_type_id)
WHERE is_deleted = false;

-- GeneralProductDiscountMap
DROP INDEX IF EXISTS general_product_discount_map_productid_discountid_policytypeid_isdeleted_key;
CREATE UNIQUE INDEX general_product_discount_map_unique
ON general_product_discount_map (product_id, discount_id, policy_type_id)
WHERE is_deleted = false;

-- GeneralAddressMapping
DROP INDEX IF EXISTS general_address_mapping_entityid_entitytypeid_addressid_isdeleted_key;
CREATE UNIQUE INDEX general_address_mapping_unique
ON general_address_mapping (entity_id, entity_type_id, address_id)
WHERE is_deleted = false;

-- GeneralContact
DROP INDEX IF EXISTS general_contact_entitytypeid_entityid_contacttype_value_isdeleted_key;
CREATE UNIQUE INDEX general_contact_value_unique
ON general_contact (entity_type_id, entity_id, contact_type, "value")
WHERE is_deleted = false;

DROP INDEX IF EXISTS general_contact_entitytypeid_entityid_contacttype_primary_isdeleted_key;
CREATE UNIQUE INDEX general_contact_primary_unique
ON general_contact (entity_type_id, entity_id, contact_type, "primary")
WHERE is_deleted = false;

-- GeneralCategoryRelation
DROP INDEX IF EXISTS general_category_relation_childcategoryid_parentcategoryid_isdeleted_key;
CREATE UNIQUE INDEX general_category_relation_unique
ON general_category_relation (child_category_id, parent_category_id)
WHERE is_deleted = false;

-- MotorMake
DROP INDEX IF EXISTS motor_make_name_isdeleted_key;
CREATE UNIQUE INDEX motor_make_name_unique
ON motor_make ("name")
WHERE is_deleted = false;

-- MotorModel
DROP INDEX IF EXISTS motor_model_name_motormakeid_motorcategoryid_isdeleted_key;
CREATE UNIQUE INDEX motor_model_name_make_category_unique
ON motor_model ("name", motor_make_id, motor_category_id)
WHERE is_deleted = false;

-- MotorVariant
DROP INDEX IF EXISTS motor_variant_name_motormodelid_isdeleted_key;
CREATE UNIQUE INDEX motor_variant_name_model_unique
ON motor_variant ("name", motor_model_id)
WHERE is_deleted = false;

-- MotorBodyType
DROP INDEX IF EXISTS motor_body_type_name_isdeleted_key;
CREATE UNIQUE INDEX motor_body_type_name_unique
ON motor_body_type ("name")
WHERE is_deleted = false;

-- MotorBodyStyle
DROP INDEX IF EXISTS motor_body_style_name_motorbodytypeid_isdeleted_key;
CREATE UNIQUE INDEX motor_body_style_name_bodytype_unique
ON motor_body_style ("name", motor_body_type_id)
WHERE is_deleted = false;

-- MotorKeyValueCategory
DROP INDEX IF EXISTS motor_key_value_category_categoryname_code_isdeleted_key;
CREATE UNIQUE INDEX motor_key_value_category_unique
ON motor_key_value_category (category_name, code)
WHERE is_deleted = false;

-- MotorKeyValueStore
DROP INDEX IF EXISTS motor_key_value_store_categoryid_keyname_parentkeyid_isdeleted_key;
CREATE UNIQUE INDEX motor_key_value_store_unique
ON motor_key_value_store (category_id, key_name, parent_key_id)
WHERE is_deleted = false;

-- MotorCategoryRelation
DROP INDEX IF EXISTS motor_category_relation_childcategoryid_parentcategoryid_isdeleted_key;
CREATE UNIQUE INDEX motor_category_relation_unique
ON motor_category_relation (child_category_id, parent_category_id)
WHERE is_deleted = false;

-- MotorRto
DROP INDEX IF EXISTS motor_rto_name_rtocode_isdeleted_key;
CREATE UNIQUE INDEX motor_rto_name_code_unique
ON motor_rto ("name", rto_code)
WHERE is_deleted = false;