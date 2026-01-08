-- ======================================================
--  Enterprise Partial Unique Index Migration (API Engine)
--  Project: API Engine
--  Purpose: Enforce uniqueness only on non-deleted records
--  Date: 2025-11-10
-- ======================================================

DROP INDEX IF EXISTS api_engine_key_value_category_category_name_code_isdeleted_key;
CREATE UNIQUE INDEX api_engine_key_value_category_unique
ON api_engine_key_value_category (category_name, code)
WHERE is_deleted = false;

DROP INDEX IF EXISTS api_engine_category_relation_childcategoryid_parentcategoryid_isdeleted_key;
CREATE UNIQUE INDEX api_engine_category_relation_unique
ON api_engine_category_relation (child_category_id, parent_category_id)
WHERE is_deleted = false;

DROP INDEX IF EXISTS api_engine_key_value_store_categoryid_keyname_parentkeyid_isdeleted_key;
CREATE UNIQUE INDEX api_engine_key_value_store_unique
ON api_engine_key_value_store (category_id, key_name, parent_key_id)
WHERE is_deleted = false;

DROP INDEX IF EXISTS insurer_registry_ginsurerid_isdeleted_key;
CREATE UNIQUE INDEX insurer_registry_unique
ON insurer_registry (g_insurer_id)
WHERE is_deleted = false;

DROP INDEX IF EXISTS insurer_product_registry_iregistryid_globid_gproductid_gsubproductid_gvehiclecategoryid_isdeleted_key;
CREATE UNIQUE INDEX insurer_product_registry_unique
ON insurer_product_registry (i_registry_id, g_lob_id, g_product_id, g_sub_product_id, g_vehicle_category_id)
WHERE is_deleted = false;

DROP INDEX IF EXISTS insurer_product_registry_env_insurerproductregistryid_environment_isdeleted_key;
CREATE UNIQUE INDEX insurer_product_registry_env_unique
ON insurer_product_registry_env (insurer_product_registry_id, environment)
WHERE is_deleted = false;

DROP INDEX IF EXISTS transform_fn_dictionary_name_code_isdeleted_key;
CREATE UNIQUE INDEX transform_fn_dictionary_unique
ON transform_fn_dictionary (name, code)
WHERE is_deleted = false;

DROP INDEX IF EXISTS field_dictionary_gproductid_name_fieldcategoryid_isdeleted_key;
CREATE UNIQUE INDEX field_dictionary_unique
ON field_dictionary (g_product_id, name, field_category_id)
WHERE is_deleted = false;

DROP INDEX IF EXISTS field_mappings_fieldid_iregistryid_apicategoryid_version_datadirection_isdeleted_key;
CREATE UNIQUE INDEX field_mappings_unique
ON field_mappings (field_id, i_registry_id, api_category_id, version, data_direction, external_field_path)
WHERE is_deleted = false;

DROP INDEX IF EXISTS form_blueprints_gproductid_apicategoryid_version_isdeleted_key;
CREATE UNIQUE INDEX form_blueprints_unique
ON form_blueprints (g_product_id, api_category_id, version)
WHERE is_deleted = false;

DROP INDEX IF EXISTS form_ui_schemas_blueprintid_version_isdeleted_key;
CREATE UNIQUE INDEX form_ui_schemas_unique
ON form_ui_schemas (blueprint_id, version)
WHERE is_deleted = false;

DROP INDEX IF EXISTS form_overlays_blueprintid_iregistryid_apiversion_isdeleted_key;
CREATE UNIQUE INDEX form_overlays_unique
ON form_overlays (blueprint_id, i_registry_id, api_version)
WHERE is_deleted = false;

DROP INDEX IF EXISTS form_sections_name_gproductid_isdeleted_key;
CREATE UNIQUE INDEX form_sections_unique
ON form_sections (name, g_product_id)
WHERE is_deleted = false;

DROP INDEX IF EXISTS form_templates_blueprintid_name_version_isdeleted_key;
CREATE UNIQUE INDEX form_templates_unique
ON form_templates (blueprint_id, name, version)
WHERE is_deleted = false;

DROP INDEX IF EXISTS form_bindings_templateid_bindingkey_iregistryid_environment_isdeleted_key;
CREATE UNIQUE INDEX form_bindings_unique
ON form_bindings (template_id, binding_key, i_registry_id, environment)
WHERE is_deleted = false;

DROP INDEX IF EXISTS schemas_name_gproductid_apicategoryid_schematypeid_version_isdeleted_key;
CREATE UNIQUE INDEX schemas_unique
ON schemas (name, g_product_id, api_category_id, schema_type, version)
WHERE is_deleted = false;

DROP INDEX IF EXISTS schema_versions_schemaid_version_isdeleted_key;
CREATE UNIQUE INDEX schema_versions_unique
ON schema_versions (schema_id, version)
WHERE is_deleted = false;

DROP INDEX IF EXISTS schema_overlays_baseschemaid_iregistryid_apiversion_isdeleted_key;
CREATE UNIQUE INDEX schema_overlays_unique
ON schema_overlays (base_schema_id, i_registry_id, api_version)
WHERE is_deleted = false;

DROP INDEX IF EXISTS schema_dependencies_schemaid_dependsonschemaid_dependencytype_isdeleted_key;
CREATE UNIQUE INDEX schema_dependencies_unique
ON schema_dependencies (schema_id, depends_on_schema_id, dependency_type)
WHERE is_deleted = false;

DROP INDEX IF EXISTS schema_bindings_schemaid_bindingcontext_bindingtargetid_environment_isdeleted_key;
CREATE UNIQUE INDEX schema_bindings_unique
ON schema_bindings (schema_id, binding_context, binding_target_id, environment)
WHERE is_deleted = false;

DROP INDEX IF EXISTS schema_validations_schemaid_validationtype_isdeleted_key;
CREATE UNIQUE INDEX schema_validations_unique
ON schema_validations (schema_id, validation_type)
WHERE is_deleted = false;

DROP INDEX IF EXISTS schema_changelog_schemaid_oldversion_newversion_changetype_isdeleted_key;
CREATE UNIQUE INDEX schema_changelog_unique
ON schema_changelog (schema_id, old_version, new_version, change_type)
WHERE is_deleted = false;

DROP INDEX IF EXISTS api_registry_iregistryid_code_isdeleted_key;
CREATE UNIQUE INDEX api_registry_unique
ON api_registry (i_registry_id, code)
WHERE is_deleted = false;

DROP INDEX IF EXISTS api_endpoints_apiregistryid_environment_protocol_isdeleted_key;
CREATE UNIQUE INDEX api_endpoints_unique
ON api_endpoints (api_registry_id, environment, protocol)
WHERE is_deleted = false;

DROP INDEX IF EXISTS api_operations_apiregistryid_apiendpointid_operationcode_protocol_version_isdeleted_key;
CREATE UNIQUE INDEX api_operations_unique
ON api_operations (api_registry_id, api_endpoint_id, operation_code, protocol, version)
WHERE is_deleted = false;

DROP INDEX IF EXISTS workflow_dictionary_code_gproductid_iregistryid_version_isdeleted_key;
CREATE UNIQUE INDEX workflow_dictionary_unique
ON workflow_dictionary (code, g_product_id, i_registry_id, version)
WHERE is_deleted = false;

DROP INDEX IF EXISTS workflow_steps_workflowdictionaryid_stepcode_isdeleted_key;
CREATE UNIQUE INDEX workflow_steps_unique
ON workflow_steps (workflow_dictionary_id, step_code)
WHERE is_deleted = false;

DROP INDEX IF EXISTS workflow_step_dependencies_stepid_dependsonstepid_dependencytype_isdeleted_key;
CREATE UNIQUE INDEX workflow_step_dependencies_unique
ON workflow_step_dependencies (step_id, depends_on_step_id, dependency_type)
WHERE is_deleted = false;

DROP INDEX IF EXISTS workflow_bindings_workflowstepid_bindingtype_bindingid_environment_isdeleted_key;
CREATE UNIQUE INDEX workflow_bindings_unique
ON workflow_bindings (workflow_step_id, binding_type, binding_id, environment)
WHERE is_deleted = false;

DROP INDEX IF EXISTS workflow_step_field_mappings_workflowstepid_fieldid_direction_isdeleted_key;
CREATE UNIQUE INDEX workflow_step_field_mappings_unique
ON workflow_step_field_mappings (workflow_step_id, field_id, direction)
WHERE is_deleted = false;

DROP INDEX IF EXISTS workflow_instances_workflowdictionaryid_instancekey_isdeleted_key;
CREATE UNIQUE INDEX workflow_instances_unique_1
ON workflow_instances (workflow_dictionary_id, instance_key)
WHERE is_deleted = false;

DROP INDEX IF EXISTS workflow_instances_entitytype_entityid_iregistryid_isdeleted_key;
CREATE UNIQUE INDEX workflow_instances_unique_2
ON workflow_instances (entity_type, entity_id, i_registry_id)
WHERE is_deleted = false;

DROP INDEX IF EXISTS workflow_step_instances_workflowinstanceid_workflowstepid_isdeleted_key;
CREATE UNIQUE INDEX workflow_step_instances_unique
ON workflow_step_instances (workflow_instance_id, workflow_step_id)
WHERE is_deleted = false;