
DROP INDEX IF EXISTS orchest_key_value_category_unique;
CREATE UNIQUE INDEX orchest_key_value_category_unique
ON orchest_key_value_category (category_name, code)
WHERE is_deleted = false;

DROP INDEX IF EXISTS orchest_category_relation_unique;
CREATE UNIQUE INDEX orchest_category_relation_unique
ON orchest_category_relation (child_category_id, parent_category_id)
WHERE is_deleted = false;

DROP INDEX IF EXISTS orchest_key_value_store_unique;
CREATE UNIQUE INDEX orchest_key_value_store_unique
ON orchest_key_value_store (category_id, key_name, parent_key_id)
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
ON workflow_step_dependencies (step_id, depends_on_step_id, dependency_type_id)
WHERE is_deleted = false;

DROP INDEX IF EXISTS workflow_bindings_workflowstepid_bindingtype_bindingid_environment_isdeleted_key;
CREATE UNIQUE INDEX workflow_bindings_unique
ON workflow_bindings (workflow_step_id, binding_type_id, binding_id, environment_id)
WHERE is_deleted = false;

DROP INDEX IF EXISTS workflow_step_field_mappings_workflowstepid_fieldid_direction_isdeleted_key;
CREATE UNIQUE INDEX workflow_step_field_mappings_unique
ON workflow_step_field_mappings (workflow_step_id, field_id, data_direction_id)
WHERE is_deleted = false;

DROP INDEX IF EXISTS workflow_instances_workflowdictionaryid_instancekey_isdeleted_key;
CREATE UNIQUE INDEX workflow_instances_unique_1
ON workflow_instances (workflow_dictionary_id, instance_key)
WHERE is_deleted = false;

DROP INDEX IF EXISTS workflow_instances_entitytype_entityid_iregistryid_isdeleted_key;
CREATE UNIQUE INDEX workflow_instances_unique_2
ON workflow_instances (entity_type_id, entity_id, i_registry_id)
WHERE is_deleted = false;

DROP INDEX IF EXISTS workflow_step_instances_workflowinstanceid_workflowstepid_isdeleted_key;
CREATE UNIQUE INDEX workflow_step_instances_unique
ON workflow_step_instances (workflow_instance_id, workflow_step_id)
WHERE is_deleted = false;


DROP INDEX IF EXISTS insurer_workflow_config_unique;
CREATE UNIQUE INDEX insurer_workflow_config_unique
ON insurer_workflow_config (i_registry_id, workflow_id, workflow_step_id, config_type)
WHERE is_deleted = false;

DROP INDEX IF EXISTS entity_type_name_unique;
CREATE UNIQUE INDEX entity_type_name_unique
ON entity_type (name, code)
WHERE is_deleted = false;