-- CreateEnum
CREATE TYPE "IntegrationStatus" AS ENUM ('in_progress', 'pending', 'configured', 'failed', 'error');

-- CreateEnum
CREATE TYPE "Environment" AS ENUM ('dev', 'prod', 'uat');

-- CreateEnum
CREATE TYPE "TransformFnCategory" AS ENUM ('string', 'date', 'numeric', 'boolean', 'json', 'array', 'object');

-- CreateEnum
CREATE TYPE "DataDirection" AS ENUM ('request', 'response', 'both');

-- CreateEnum
CREATE TYPE "OverlayType" AS ENUM ('add', 'override', 'remove');

-- CreateEnum
CREATE TYPE "CompatibilityMode" AS ENUM ('backward', 'forward', 'full', 'none');

-- CreateEnum
CREATE TYPE "SchemaDependencyType" AS ENUM ('extends', 'references', 'imports', 'validates_with');

-- CreateEnum
CREATE TYPE "BindingContext" AS ENUM ('api_endpoint', 'form_template', 'workflow_step');

-- CreateEnum
CREATE TYPE "BindingTargetType" AS ENUM ('api_operation', 'form_blueprint', 'workflow');

-- CreateEnum
CREATE TYPE "ValidationType" AS ENUM ('syntax', 'compatibility', 'performance');

-- CreateEnum
CREATE TYPE "ValidationStatus" AS ENUM ('passed', 'failed', 'warning');

-- CreateEnum
CREATE TYPE "ChangeType" AS ENUM ('created', 'updated', 'deprecated', 'deleted');

-- CreateEnum
CREATE TYPE "ApiProtocol" AS ENUM ('rest', 'graphql', 'soap', 'webhook');

-- CreateEnum
CREATE TYPE "ApiStatus" AS ENUM ('active', 'inactive', 'deprecated');

-- CreateEnum
CREATE TYPE "AuthType" AS ENUM ('basic', 'api_key', 'oauth2', 'jwt', 'other');

-- CreateEnum
CREATE TYPE "GraphqlOperationType" AS ENUM ('query', 'mutation', 'subscription');

-- CreateEnum
CREATE TYPE "HttpMethod" AS ENUM ('GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS');

-- CreateEnum
CREATE TYPE "StepType" AS ENUM ('form', 'api_call', 'decision', 'approval', 'webhook');

-- CreateEnum
CREATE TYPE "WorkflowDependencyType" AS ENUM ('prerequisite', 'conditional', 'parallel_join_all', 'parallel_join_any', 'event_wait', 'webhook_callback', 'approval_gate', 'data_ready', 'sla_timeout', 'error_gate', 'manual_trigger');

-- CreateEnum
CREATE TYPE "BindingType" AS ENUM ('form_template', 'api_operation', 'external_api', 'insurer_registry');

-- CreateEnum
CREATE TYPE "EntityType" AS ENUM ('quote', 'proposal', 'claim', 'policy', 'customer');

-- CreateEnum
CREATE TYPE "WorkflowStatus" AS ENUM ('running', 'completed', 'failed', 'cancelled', 'paused');

-- CreateEnum
CREATE TYPE "WorkflowStepStatus" AS ENUM ('pending', 'running', 'completed', 'failed', 'skipped', 'cancelled');

-- CreateTable
CREATE TABLE "api_engine_key_value_category" (
    "id" TEXT NOT NULL,
    "category_name" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "description" TEXT,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "is_deleted" BOOLEAN NOT NULL DEFAULT false,
    "created_by" TEXT,
    "updated_by" TEXT,
    "deleted_by" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    "deleted_at" TIMESTAMP(3),

    CONSTRAINT "api_engine_key_value_category_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "api_engine_category_relation" (
    "id" TEXT NOT NULL,
    "child_category_id" TEXT NOT NULL,
    "parent_category_id" TEXT NOT NULL,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "is_deleted" BOOLEAN NOT NULL DEFAULT false,
    "created_by" TEXT,
    "updated_by" TEXT,
    "deleted_by" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    "deleted_at" TIMESTAMP(3),

    CONSTRAINT "api_engine_category_relation_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "api_engine_key_value_store" (
    "id" TEXT NOT NULL,
    "category_id" TEXT NOT NULL,
    "key_name" TEXT NOT NULL,
    "parent_key_id" TEXT,
    "metadata" JSONB,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "is_deleted" BOOLEAN NOT NULL DEFAULT false,
    "created_by" TEXT,
    "updated_by" TEXT,
    "deleted_by" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    "deleted_at" TIMESTAMP(3),

    CONSTRAINT "api_engine_key_value_store_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "insurer_registry" (
    "id" TEXT NOT NULL,
    "g_insurer_id" TEXT NOT NULL,
    "last_checked_at" TIMESTAMP(3),
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "is_deleted" BOOLEAN NOT NULL DEFAULT false,
    "created_by" TEXT,
    "updated_by" TEXT,
    "deleted_by" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    "deleted_at" TIMESTAMP(3),

    CONSTRAINT "insurer_registry_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "insurer_product_registry" (
    "id" TEXT NOT NULL,
    "i_registry_id" TEXT NOT NULL,
    "g_lob_id" TEXT NOT NULL,
    "g_product_id" TEXT,
    "g_sub_product_id" TEXT,
    "g_vehicle_category_id" TEXT,
    "environment" "Environment" NOT NULL,
    "integration_status" "IntegrationStatus" NOT NULL DEFAULT 'pending',
    "onboarded_at" TIMESTAMP(3),
    "notes" TEXT,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "is_deleted" BOOLEAN NOT NULL DEFAULT false,
    "created_by" TEXT,
    "updated_by" TEXT,
    "deleted_by" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    "deleted_at" TIMESTAMP(3),

    CONSTRAINT "insurer_product_registry_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "transform_fn_dictionary" (
    "id" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "category_id" "TransformFnCategory" NOT NULL,
    "sample_input" JSONB,
    "sample_output" JSONB,
    "config_schema" JSONB,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "is_deleted" BOOLEAN NOT NULL DEFAULT false,
    "created_by" TEXT,
    "updated_by" TEXT,
    "deleted_by" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    "deleted_at" TIMESTAMP(3),

    CONSTRAINT "transform_fn_dictionary_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "field_dictionary" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "label" TEXT NOT NULL,
    "data_type_id" TEXT NOT NULL,
    "constraints" JSONB,
    "widget_type_id" TEXT,
    "widget_options" JSONB,
    "field_category_id" TEXT NOT NULL,
    "is_required" BOOLEAN NOT NULL DEFAULT false,
    "g_product_id" TEXT NOT NULL,
    "description" TEXT,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "is_deleted" BOOLEAN NOT NULL DEFAULT false,
    "created_by" TEXT,
    "updated_by" TEXT,
    "deleted_by" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    "deleted_at" TIMESTAMP(3),

    CONSTRAINT "field_dictionary_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "field_mappings" (
    "id" TEXT NOT NULL,
    "field_id" TEXT NOT NULL,
    "i_registry_id" TEXT NOT NULL,
    "api_category_id" TEXT NOT NULL,
    "external_field_path" TEXT NOT NULL,
    "data_direction" "DataDirection" NOT NULL,
    "transform_fn" TEXT,
    "mapping_config" JSONB,
    "version" TEXT NOT NULL DEFAULT '0.1',
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "is_deleted" BOOLEAN NOT NULL DEFAULT false,
    "created_by" TEXT,
    "updated_by" TEXT,
    "deleted_by" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    "deleted_at" TIMESTAMP(3),

    CONSTRAINT "field_mappings_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "form_blueprints" (
    "id" TEXT NOT NULL,
    "g_product_id" TEXT NOT NULL,
    "api_category_id" TEXT NOT NULL,
    "version" TEXT NOT NULL,
    "json_schema" JSONB NOT NULL,
    "effective_from" TIMESTAMP(3) NOT NULL,
    "effective_to" TIMESTAMP(3),
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "is_deleted" BOOLEAN NOT NULL DEFAULT false,
    "created_by" TEXT,
    "updated_by" TEXT,
    "deleted_by" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    "deleted_at" TIMESTAMP(3),

    CONSTRAINT "form_blueprints_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "form_ui_schemas" (
    "id" TEXT NOT NULL,
    "blueprint_id" TEXT NOT NULL,
    "version" TEXT NOT NULL,
    "ui_schema" JSONB NOT NULL,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "is_deleted" BOOLEAN NOT NULL DEFAULT false,
    "created_by" TEXT,
    "updated_by" TEXT,
    "deleted_by" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    "deleted_at" TIMESTAMP(3),

    CONSTRAINT "form_ui_schemas_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "form_overlays" (
    "id" TEXT NOT NULL,
    "blueprint_id" TEXT NOT NULL,
    "i_registry_id" TEXT NOT NULL,
    "overlay_schema" JSONB NOT NULL,
    "overlay_ui_schema" JSONB,
    "api_version" TEXT NOT NULL,
    "overlay_type" "OverlayType",
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "is_deleted" BOOLEAN NOT NULL DEFAULT false,
    "created_by" TEXT,
    "updated_by" TEXT,
    "deleted_by" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    "deleted_at" TIMESTAMP(3),

    CONSTRAINT "form_overlays_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "form_sections" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "display_label" TEXT NOT NULL,
    "description" TEXT,
    "field_keys" TEXT[],
    "g_product_id" TEXT NOT NULL,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "is_deleted" BOOLEAN NOT NULL DEFAULT false,
    "created_by" TEXT,
    "updated_by" TEXT,
    "deleted_by" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    "deleted_at" TIMESTAMP(3),

    CONSTRAINT "form_sections_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "form_templates" (
    "id" TEXT NOT NULL,
    "blueprint_id" TEXT NOT NULL,
    "ui_schema_id" TEXT NOT NULL,
    "section_ids" TEXT[],
    "name" TEXT NOT NULL,
    "display_label" TEXT NOT NULL,
    "validation_rules" JSONB,
    "conditional_logic" JSONB,
    "version" TEXT NOT NULL,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "is_deleted" BOOLEAN NOT NULL DEFAULT false,
    "created_by" TEXT,
    "updated_by" TEXT,
    "deleted_by" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    "deleted_at" TIMESTAMP(3),

    CONSTRAINT "form_templates_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "form_bindings" (
    "id" TEXT NOT NULL,
    "template_id" TEXT NOT NULL,
    "workflow_step_id" TEXT NOT NULL,
    "i_registry_id" TEXT NOT NULL,
    "environment" "Environment" NOT NULL,
    "binding_key" TEXT NOT NULL,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "is_deleted" BOOLEAN NOT NULL DEFAULT false,
    "created_by" TEXT,
    "updated_by" TEXT,
    "deleted_by" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    "deleted_at" TIMESTAMP(3),

    CONSTRAINT "form_bindings_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "schemas" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "g_product_id" TEXT NOT NULL,
    "api_category_id" TEXT,
    "schema_type" TEXT NOT NULL,
    "version" TEXT NOT NULL,
    "json_schema" JSONB NOT NULL,
    "compatibility_mode" "CompatibilityMode" NOT NULL DEFAULT 'backward',
    "effective_from" TIMESTAMP(3) NOT NULL,
    "effective_to" TIMESTAMP(3),
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "is_deleted" BOOLEAN NOT NULL DEFAULT false,
    "created_by" TEXT,
    "updated_by" TEXT,
    "deleted_by" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    "deleted_at" TIMESTAMP(3),

    CONSTRAINT "schemas_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "schema_versions" (
    "id" TEXT NOT NULL,
    "schema_id" TEXT NOT NULL,
    "parent_version_id" TEXT,
    "version" TEXT NOT NULL,
    "compatibility_check_result" JSONB,
    "breaking_changes" TEXT[],
    "migration_script" TEXT,
    "is_production_ready" BOOLEAN NOT NULL DEFAULT false,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "is_deleted" BOOLEAN NOT NULL DEFAULT false,
    "created_by" TEXT,
    "updated_by" TEXT,
    "deleted_by" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    "deleted_at" TIMESTAMP(3),

    CONSTRAINT "schema_versions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "schema_overlays" (
    "id" TEXT NOT NULL,
    "base_schema_id" TEXT NOT NULL,
    "i_registry_id" TEXT NOT NULL,
    "overlay_name" TEXT NOT NULL,
    "overlay_schema" JSONB NOT NULL,
    "overlay_type" "OverlayType" NOT NULL,
    "api_version" TEXT NOT NULL,
    "priority" INTEGER NOT NULL DEFAULT 0,
    "effective_from" TIMESTAMP(3) NOT NULL,
    "effective_to" TIMESTAMP(3),
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "is_deleted" BOOLEAN NOT NULL DEFAULT false,
    "created_by" TEXT,
    "updated_by" TEXT,
    "deleted_by" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    "deleted_at" TIMESTAMP(3),

    CONSTRAINT "schema_overlays_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "schema_dependencies" (
    "id" TEXT NOT NULL,
    "schema_id" TEXT NOT NULL,
    "depends_on_schema_id" TEXT NOT NULL,
    "dependency_type" "SchemaDependencyType" NOT NULL,
    "version_constraint" TEXT,
    "is_required" BOOLEAN NOT NULL DEFAULT true,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "is_deleted" BOOLEAN NOT NULL DEFAULT false,
    "created_by" TEXT,
    "updated_by" TEXT,
    "deleted_by" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    "deleted_at" TIMESTAMP(3),

    CONSTRAINT "schema_dependencies_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "schema_bindings" (
    "id" TEXT NOT NULL,
    "schema_id" TEXT NOT NULL,
    "binding_context" "BindingContext" NOT NULL,
    "binding_target_id" TEXT NOT NULL,
    "binding_target_type" "BindingTargetType" NOT NULL,
    "environment" "Environment" NOT NULL,
    "version_pinned" TEXT,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "is_deleted" BOOLEAN NOT NULL DEFAULT false,
    "created_by" TEXT,
    "updated_by" TEXT,
    "deleted_by" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    "deleted_at" TIMESTAMP(3),
    "apiEngineKeyValueStoreId" TEXT,

    CONSTRAINT "schema_bindings_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "schema_validations" (
    "id" TEXT NOT NULL,
    "schema_id" TEXT NOT NULL,
    "validation_type" "ValidationType" NOT NULL,
    "validation_status" "ValidationStatus" NOT NULL,
    "validation_results" JSONB NOT NULL,
    "test_data_sample" JSONB,
    "performance_metricts" JSONB,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "is_deleted" BOOLEAN NOT NULL DEFAULT false,
    "created_by" TEXT,
    "updated_by" TEXT,
    "deleted_by" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    "deleted_at" TIMESTAMP(3),

    CONSTRAINT "schema_validations_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "schema_changelog" (
    "id" TEXT NOT NULL,
    "schema_id" TEXT NOT NULL,
    "change_type" "ChangeType" NOT NULL,
    "old_version" TEXT,
    "new_version" TEXT,
    "changes_summary" JSONB NOT NULL,
    "change_reason" TEXT,
    "impact_analysis" JSONB,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "is_deleted" BOOLEAN NOT NULL DEFAULT false,
    "created_by" TEXT,
    "updated_by" TEXT,
    "deleted_by" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    "deleted_at" TIMESTAMP(3),

    CONSTRAINT "schema_changelog_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "api_registry" (
    "id" TEXT NOT NULL,
    "i_registry_id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "g_product_id" TEXT NOT NULL,
    "description" TEXT,
    "status" "ApiStatus" NOT NULL DEFAULT 'active',
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "is_deleted" BOOLEAN NOT NULL DEFAULT false,
    "created_by" TEXT,
    "updated_by" TEXT,
    "deleted_by" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    "deleted_at" TIMESTAMP(3),

    CONSTRAINT "api_registry_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "api_endpoints" (
    "id" TEXT NOT NULL,
    "api_registry_id" TEXT NOT NULL,
    "environment" "Environment" NOT NULL,
    "endpoint_url" TEXT NOT NULL,
    "protocol" "ApiProtocol" NOT NULL,
    "wsdl_url" TEXT,
    "graphql_schema_location" TEXT,
    "openapi_spec_url" TEXT,
    "webhook_url" TEXT,
    "operations_config" JSONB,
    "auth_type" "AuthType",
    "auth_config" JSONB,
    "timeout_ms" INTEGER DEFAULT 15000,
    "rate_limit_config" JSONB,
    "retry_policy" JSONB,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "is_deleted" BOOLEAN NOT NULL DEFAULT false,
    "created_by" TEXT,
    "updated_by" TEXT,
    "deleted_by" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    "deleted_at" TIMESTAMP(3),

    CONSTRAINT "api_endpoints_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "api_operations" (
    "id" TEXT NOT NULL,
    "api_registry_id" TEXT NOT NULL,
    "api_endpoint_id" TEXT NOT NULL,
    "operation_code" TEXT NOT NULL,
    "api_category_id" TEXT NOT NULL,
    "protocol" "ApiProtocol" NOT NULL,
    "http_method" "HttpMethod",
    "graphql_operation_type" "GraphqlOperationType",
    "soap_action" TEXT,
    "path_template" TEXT,
    "request_schema_id" TEXT,
    "response_schema_id" TEXT,
    "notification_schema_id" TEXT,
    "headers_config" JSONB,
    "payload_example" JSONB,
    "version" TEXT NOT NULL DEFAULT '1.0',
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "is_deleted" BOOLEAN NOT NULL DEFAULT false,
    "created_by" TEXT,
    "updated_by" TEXT,
    "deleted_by" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    "deleted_at" TIMESTAMP(3),

    CONSTRAINT "api_operations_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "workflow_dictionary" (
    "id" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "g_product_id" TEXT NOT NULL,
    "i_registry_id" TEXT NOT NULL,
    "workflow_category" TEXT,
    "description" TEXT,
    "version" TEXT NOT NULL,
    "effective_from" TIMESTAMP(3),
    "effective_to" TIMESTAMP(3),
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "is_deleted" BOOLEAN NOT NULL DEFAULT false,
    "created_by" TEXT,
    "updated_by" TEXT,
    "deleted_by" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    "deleted_at" TIMESTAMP(3),

    CONSTRAINT "workflow_dictionary_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "workflow_steps" (
    "id" TEXT NOT NULL,
    "workflow_dictionary_id" TEXT NOT NULL,
    "step_code" TEXT NOT NULL,
    "step_name" TEXT NOT NULL,
    "step_type" "StepType" NOT NULL,
    "step_order" INTEGER NOT NULL,
    "is_parallel" BOOLEAN NOT NULL DEFAULT false,
    "is_optional" BOOLEAN NOT NULL DEFAULT false,
    "config" JSONB,
    "schema_id" TEXT,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "is_deleted" BOOLEAN NOT NULL DEFAULT false,
    "created_by" TEXT,
    "updated_by" TEXT,
    "deleted_by" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    "deleted_at" TIMESTAMP(3),

    CONSTRAINT "workflow_steps_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "workflow_step_dependencies" (
    "id" TEXT NOT NULL,
    "step_id" TEXT NOT NULL,
    "depends_on_step_id" TEXT NOT NULL,
    "dependency_type" "WorkflowDependencyType" NOT NULL,
    "condition_expression" TEXT,
    "description" TEXT,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "is_deleted" BOOLEAN NOT NULL DEFAULT false,
    "created_by" TEXT,
    "updated_by" TEXT,
    "deleted_by" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    "deleted_at" TIMESTAMP(3),

    CONSTRAINT "workflow_step_dependencies_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "workflow_bindings" (
    "id" TEXT NOT NULL,
    "workflow_step_id" TEXT NOT NULL,
    "binding_type" "BindingType" NOT NULL,
    "binding_id" TEXT NOT NULL,
    "binding_config" JSONB,
    "environment" "Environment" NOT NULL,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "is_deleted" BOOLEAN NOT NULL DEFAULT false,
    "created_by" TEXT,
    "updated_by" TEXT,
    "deleted_by" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    "deleted_at" TIMESTAMP(3),

    CONSTRAINT "workflow_bindings_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "workflow_step_field_mappings" (
    "id" TEXT NOT NULL,
    "workflow_step_id" TEXT NOT NULL,
    "field_id" TEXT NOT NULL,
    "external_field" TEXT,
    "direction" "DataDirection" NOT NULL,
    "mapping_config" JSONB,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "is_deleted" BOOLEAN NOT NULL DEFAULT false,
    "created_by" TEXT,
    "updated_by" TEXT,
    "deleted_by" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    "deleted_at" TIMESTAMP(3),

    CONSTRAINT "workflow_step_field_mappings_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "workflow_instances" (
    "id" TEXT NOT NULL,
    "workflow_dictionary_id" TEXT NOT NULL,
    "instance_key" TEXT,
    "i_registry_id" TEXT,
    "entity_type" "EntityType",
    "entity_id" TEXT,
    "status" "WorkflowStatus" NOT NULL DEFAULT 'running',
    "started_by" TEXT,
    "started_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "completed_at" TIMESTAMP(3),
    "error_message" TEXT,
    "context_data" JSONB,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "is_deleted" BOOLEAN NOT NULL DEFAULT false,
    "created_by" TEXT,
    "updated_by" TEXT,
    "deleted_by" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    "deleted_at" TIMESTAMP(3),

    CONSTRAINT "workflow_instances_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "workflow_step_instances" (
    "id" TEXT NOT NULL,
    "workflow_instance_id" TEXT NOT NULL,
    "workflow_step_id" TEXT NOT NULL,
    "status" "WorkflowStepStatus" NOT NULL DEFAULT 'pending',
    "input_data" JSONB,
    "output_data" JSONB,
    "error_message" TEXT,
    "retry_count" INTEGER NOT NULL DEFAULT 0,
    "started_at" TIMESTAMP(3),
    "completed_at" TIMESTAMP(3),
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "is_deleted" BOOLEAN NOT NULL DEFAULT false,
    "created_by" TEXT,
    "updated_by" TEXT,
    "deleted_by" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    "deleted_at" TIMESTAMP(3),

    CONSTRAINT "workflow_step_instances_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "api_engine_key_value_category_category_name_key" ON "api_engine_key_value_category"("category_name");

-- CreateIndex
CREATE INDEX "api_engine_key_value_category_is_active_is_deleted_idx" ON "api_engine_key_value_category"("is_active", "is_deleted");

-- CreateIndex
CREATE UNIQUE INDEX "api_engine_key_value_category_category_name_is_deleted_key" ON "api_engine_key_value_category"("category_name", "is_deleted");

-- CreateIndex
CREATE INDEX "api_engine_category_relation_is_active_is_deleted_idx" ON "api_engine_category_relation"("is_active", "is_deleted");

-- CreateIndex
CREATE UNIQUE INDEX "api_engine_category_relation_child_category_id_parent_categ_key" ON "api_engine_category_relation"("child_category_id", "parent_category_id", "is_deleted");

-- CreateIndex
CREATE INDEX "api_engine_key_value_store_category_id_parent_key_id_idx" ON "api_engine_key_value_store"("category_id", "parent_key_id");

-- CreateIndex
CREATE INDEX "api_engine_key_value_store_category_id_idx" ON "api_engine_key_value_store"("category_id");

-- CreateIndex
CREATE INDEX "api_engine_key_value_store_is_active_is_deleted_idx" ON "api_engine_key_value_store"("is_active", "is_deleted");

-- CreateIndex
CREATE UNIQUE INDEX "api_engine_key_value_store_category_id_key_name_is_deleted_key" ON "api_engine_key_value_store"("category_id", "key_name", "is_deleted");

-- CreateIndex
CREATE INDEX "insurer_registry_g_insurer_id_idx" ON "insurer_registry"("g_insurer_id");

-- CreateIndex
CREATE INDEX "insurer_registry_is_active_is_deleted_idx" ON "insurer_registry"("is_active", "is_deleted");

-- CreateIndex
CREATE UNIQUE INDEX "insurer_registry_g_insurer_id_is_deleted_key" ON "insurer_registry"("g_insurer_id", "is_deleted");

-- CreateIndex
CREATE INDEX "insurer_product_registry_i_registry_id_idx" ON "insurer_product_registry"("i_registry_id");

-- CreateIndex
CREATE INDEX "insurer_product_registry_g_lob_id_idx" ON "insurer_product_registry"("g_lob_id");

-- CreateIndex
CREATE INDEX "insurer_product_registry_g_product_id_idx" ON "insurer_product_registry"("g_product_id");

-- CreateIndex
CREATE INDEX "insurer_product_registry_g_sub_product_id_idx" ON "insurer_product_registry"("g_sub_product_id");

-- CreateIndex
CREATE INDEX "insurer_product_registry_g_vehicle_category_id_idx" ON "insurer_product_registry"("g_vehicle_category_id");

-- CreateIndex
CREATE INDEX "insurer_product_registry_environment_idx" ON "insurer_product_registry"("environment");

-- CreateIndex
CREATE INDEX "insurer_product_registry_is_active_is_deleted_idx" ON "insurer_product_registry"("is_active", "is_deleted");

-- CreateIndex
CREATE UNIQUE INDEX "insurer_product_registry_i_registry_id_g_lob_id_g_product_i_key" ON "insurer_product_registry"("i_registry_id", "g_lob_id", "g_product_id", "g_sub_product_id", "g_vehicle_category_id", "environment", "is_deleted");

-- CreateIndex
CREATE INDEX "transform_fn_dictionary_category_id_idx" ON "transform_fn_dictionary"("category_id");

-- CreateIndex
CREATE INDEX "transform_fn_dictionary_is_active_is_deleted_idx" ON "transform_fn_dictionary"("is_active", "is_deleted");

-- CreateIndex
CREATE UNIQUE INDEX "transform_fn_dictionary_code_is_deleted_key" ON "transform_fn_dictionary"("code", "is_deleted");

-- CreateIndex
CREATE INDEX "field_dictionary_g_product_id_idx" ON "field_dictionary"("g_product_id");

-- CreateIndex
CREATE INDEX "field_dictionary_field_category_id_idx" ON "field_dictionary"("field_category_id");

-- CreateIndex
CREATE INDEX "field_dictionary_data_type_id_idx" ON "field_dictionary"("data_type_id");

-- CreateIndex
CREATE INDEX "field_dictionary_widget_type_id_idx" ON "field_dictionary"("widget_type_id");

-- CreateIndex
CREATE INDEX "field_dictionary_is_active_is_deleted_idx" ON "field_dictionary"("is_active", "is_deleted");

-- CreateIndex
CREATE UNIQUE INDEX "field_dictionary_g_product_id_name_field_category_id_is_del_key" ON "field_dictionary"("g_product_id", "name", "field_category_id", "is_deleted");

-- CreateIndex
CREATE INDEX "field_mappings_field_id_idx" ON "field_mappings"("field_id");

-- CreateIndex
CREATE INDEX "field_mappings_i_registry_id_idx" ON "field_mappings"("i_registry_id");

-- CreateIndex
CREATE INDEX "field_mappings_api_category_id_idx" ON "field_mappings"("api_category_id");

-- CreateIndex
CREATE INDEX "field_mappings_transform_fn_idx" ON "field_mappings"("transform_fn");

-- CreateIndex
CREATE INDEX "field_mappings_data_direction_idx" ON "field_mappings"("data_direction");

-- CreateIndex
CREATE INDEX "field_mappings_is_active_is_deleted_idx" ON "field_mappings"("is_active", "is_deleted");

-- CreateIndex
CREATE UNIQUE INDEX "field_mappings_field_id_i_registry_id_api_category_id_versi_key" ON "field_mappings"("field_id", "i_registry_id", "api_category_id", "version", "data_direction", "is_deleted");

-- CreateIndex
CREATE INDEX "form_blueprints_g_product_id_idx" ON "form_blueprints"("g_product_id");

-- CreateIndex
CREATE INDEX "form_blueprints_api_category_id_idx" ON "form_blueprints"("api_category_id");

-- CreateIndex
CREATE INDEX "form_blueprints_is_active_is_deleted_idx" ON "form_blueprints"("is_active", "is_deleted");

-- CreateIndex
CREATE UNIQUE INDEX "form_blueprints_g_product_id_api_category_id_version_is_del_key" ON "form_blueprints"("g_product_id", "api_category_id", "version", "is_deleted");

-- CreateIndex
CREATE INDEX "form_ui_schemas_blueprint_id_idx" ON "form_ui_schemas"("blueprint_id");

-- CreateIndex
CREATE INDEX "form_ui_schemas_is_active_is_deleted_idx" ON "form_ui_schemas"("is_active", "is_deleted");

-- CreateIndex
CREATE UNIQUE INDEX "form_ui_schemas_blueprint_id_version_is_deleted_key" ON "form_ui_schemas"("blueprint_id", "version", "is_deleted");

-- CreateIndex
CREATE INDEX "form_overlays_blueprint_id_idx" ON "form_overlays"("blueprint_id");

-- CreateIndex
CREATE INDEX "form_overlays_i_registry_id_idx" ON "form_overlays"("i_registry_id");

-- CreateIndex
CREATE INDEX "form_overlays_is_active_is_deleted_idx" ON "form_overlays"("is_active", "is_deleted");

-- CreateIndex
CREATE UNIQUE INDEX "form_overlays_blueprint_id_i_registry_id_api_version_is_del_key" ON "form_overlays"("blueprint_id", "i_registry_id", "api_version", "is_deleted");

-- CreateIndex
CREATE INDEX "form_sections_g_product_id_idx" ON "form_sections"("g_product_id");

-- CreateIndex
CREATE INDEX "form_sections_is_active_is_deleted_idx" ON "form_sections"("is_active", "is_deleted");

-- CreateIndex
CREATE UNIQUE INDEX "form_sections_name_g_product_id_is_deleted_key" ON "form_sections"("name", "g_product_id", "is_deleted");

-- CreateIndex
CREATE INDEX "form_templates_blueprint_id_idx" ON "form_templates"("blueprint_id");

-- CreateIndex
CREATE INDEX "form_templates_ui_schema_id_idx" ON "form_templates"("ui_schema_id");

-- CreateIndex
CREATE INDEX "form_templates_is_active_is_deleted_idx" ON "form_templates"("is_active", "is_deleted");

-- CreateIndex
CREATE UNIQUE INDEX "form_templates_blueprint_id_name_version_is_deleted_key" ON "form_templates"("blueprint_id", "name", "version", "is_deleted");

-- CreateIndex
CREATE INDEX "form_bindings_template_id_idx" ON "form_bindings"("template_id");

-- CreateIndex
CREATE INDEX "form_bindings_i_registry_id_idx" ON "form_bindings"("i_registry_id");

-- CreateIndex
CREATE INDEX "form_bindings_workflow_step_id_idx" ON "form_bindings"("workflow_step_id");

-- CreateIndex
CREATE INDEX "form_bindings_is_active_is_deleted_idx" ON "form_bindings"("is_active", "is_deleted");

-- CreateIndex
CREATE UNIQUE INDEX "form_bindings_template_id_binding_key_i_registry_id_environ_key" ON "form_bindings"("template_id", "binding_key", "i_registry_id", "environment", "is_deleted");

-- CreateIndex
CREATE INDEX "schemas_g_product_id_idx" ON "schemas"("g_product_id");

-- CreateIndex
CREATE INDEX "schemas_api_category_id_idx" ON "schemas"("api_category_id");

-- CreateIndex
CREATE INDEX "schemas_schema_type_idx" ON "schemas"("schema_type");

-- CreateIndex
CREATE INDEX "schemas_version_idx" ON "schemas"("version");

-- CreateIndex
CREATE INDEX "schemas_is_active_is_deleted_idx" ON "schemas"("is_active", "is_deleted");

-- CreateIndex
CREATE UNIQUE INDEX "schemas_name_g_product_id_api_category_id_schema_type_versi_key" ON "schemas"("name", "g_product_id", "api_category_id", "schema_type", "version", "is_deleted");

-- CreateIndex
CREATE INDEX "schema_versions_schema_id_idx" ON "schema_versions"("schema_id");

-- CreateIndex
CREATE INDEX "schema_versions_parent_version_id_idx" ON "schema_versions"("parent_version_id");

-- CreateIndex
CREATE INDEX "schema_versions_is_active_is_deleted_idx" ON "schema_versions"("is_active", "is_deleted");

-- CreateIndex
CREATE UNIQUE INDEX "schema_versions_schema_id_version_is_deleted_key" ON "schema_versions"("schema_id", "version", "is_deleted");

-- CreateIndex
CREATE INDEX "schema_overlays_base_schema_id_idx" ON "schema_overlays"("base_schema_id");

-- CreateIndex
CREATE INDEX "schema_overlays_i_registry_id_idx" ON "schema_overlays"("i_registry_id");

-- CreateIndex
CREATE INDEX "schema_overlays_api_version_idx" ON "schema_overlays"("api_version");

-- CreateIndex
CREATE INDEX "schema_overlays_is_active_is_deleted_idx" ON "schema_overlays"("is_active", "is_deleted");

-- CreateIndex
CREATE UNIQUE INDEX "schema_overlays_base_schema_id_i_registry_id_api_version_is_key" ON "schema_overlays"("base_schema_id", "i_registry_id", "api_version", "is_deleted");

-- CreateIndex
CREATE INDEX "schema_dependencies_schema_id_idx" ON "schema_dependencies"("schema_id");

-- CreateIndex
CREATE INDEX "schema_dependencies_depends_on_schema_id_idx" ON "schema_dependencies"("depends_on_schema_id");

-- CreateIndex
CREATE INDEX "schema_dependencies_dependency_type_idx" ON "schema_dependencies"("dependency_type");

-- CreateIndex
CREATE INDEX "schema_dependencies_is_active_is_deleted_idx" ON "schema_dependencies"("is_active", "is_deleted");

-- CreateIndex
CREATE UNIQUE INDEX "schema_dependencies_schema_id_depends_on_schema_id_dependen_key" ON "schema_dependencies"("schema_id", "depends_on_schema_id", "dependency_type", "is_deleted");

-- CreateIndex
CREATE INDEX "schema_bindings_schema_id_idx" ON "schema_bindings"("schema_id");

-- CreateIndex
CREATE INDEX "schema_bindings_binding_target_id_idx" ON "schema_bindings"("binding_target_id");

-- CreateIndex
CREATE INDEX "schema_bindings_environment_idx" ON "schema_bindings"("environment");

-- CreateIndex
CREATE INDEX "schema_bindings_is_active_is_deleted_idx" ON "schema_bindings"("is_active", "is_deleted");

-- CreateIndex
CREATE UNIQUE INDEX "schema_bindings_schema_id_binding_context_binding_target_id_key" ON "schema_bindings"("schema_id", "binding_context", "binding_target_id", "environment", "is_deleted");

-- CreateIndex
CREATE INDEX "schema_validations_schema_id_idx" ON "schema_validations"("schema_id");

-- CreateIndex
CREATE INDEX "schema_validations_validation_type_idx" ON "schema_validations"("validation_type");

-- CreateIndex
CREATE INDEX "schema_validations_validation_status_idx" ON "schema_validations"("validation_status");

-- CreateIndex
CREATE INDEX "schema_validations_is_active_is_deleted_idx" ON "schema_validations"("is_active", "is_deleted");

-- CreateIndex
CREATE UNIQUE INDEX "schema_validations_schema_id_validation_type_is_deleted_key" ON "schema_validations"("schema_id", "validation_type", "is_deleted");

-- CreateIndex
CREATE INDEX "schema_changelog_schema_id_idx" ON "schema_changelog"("schema_id");

-- CreateIndex
CREATE INDEX "schema_changelog_old_version_idx" ON "schema_changelog"("old_version");

-- CreateIndex
CREATE INDEX "schema_changelog_new_version_idx" ON "schema_changelog"("new_version");

-- CreateIndex
CREATE INDEX "schema_changelog_is_active_is_deleted_idx" ON "schema_changelog"("is_active", "is_deleted");

-- CreateIndex
CREATE UNIQUE INDEX "schema_changelog_schema_id_old_version_new_version_change_t_key" ON "schema_changelog"("schema_id", "old_version", "new_version", "change_type", "is_deleted");

-- CreateIndex
CREATE INDEX "api_registry_i_registry_id_idx" ON "api_registry"("i_registry_id");

-- CreateIndex
CREATE INDEX "api_registry_g_product_id_idx" ON "api_registry"("g_product_id");

-- CreateIndex
CREATE INDEX "api_registry_is_active_is_deleted_idx" ON "api_registry"("is_active", "is_deleted");

-- CreateIndex
CREATE UNIQUE INDEX "api_registry_i_registry_id_code_is_deleted_key" ON "api_registry"("i_registry_id", "code", "is_deleted");

-- CreateIndex
CREATE INDEX "api_endpoints_api_registry_id_idx" ON "api_endpoints"("api_registry_id");

-- CreateIndex
CREATE INDEX "api_endpoints_environment_idx" ON "api_endpoints"("environment");

-- CreateIndex
CREATE INDEX "api_endpoints_is_active_is_deleted_idx" ON "api_endpoints"("is_active", "is_deleted");

-- CreateIndex
CREATE UNIQUE INDEX "api_endpoints_api_registry_id_environment_protocol_is_delet_key" ON "api_endpoints"("api_registry_id", "environment", "protocol", "is_deleted");

-- CreateIndex
CREATE INDEX "api_operations_api_registry_id_idx" ON "api_operations"("api_registry_id");

-- CreateIndex
CREATE INDEX "api_operations_api_category_id_idx" ON "api_operations"("api_category_id");

-- CreateIndex
CREATE INDEX "api_operations_operation_code_idx" ON "api_operations"("operation_code");

-- CreateIndex
CREATE INDEX "api_operations_is_active_is_deleted_idx" ON "api_operations"("is_active", "is_deleted");

-- CreateIndex
CREATE UNIQUE INDEX "api_operations_api_registry_id_api_endpoint_id_operation_co_key" ON "api_operations"("api_registry_id", "api_endpoint_id", "operation_code", "protocol", "version", "is_deleted");

-- CreateIndex
CREATE INDEX "workflow_dictionary_i_registry_id_idx" ON "workflow_dictionary"("i_registry_id");

-- CreateIndex
CREATE INDEX "workflow_dictionary_g_product_id_idx" ON "workflow_dictionary"("g_product_id");

-- CreateIndex
CREATE INDEX "workflow_dictionary_code_idx" ON "workflow_dictionary"("code");

-- CreateIndex
CREATE INDEX "workflow_dictionary_is_active_is_deleted_idx" ON "workflow_dictionary"("is_active", "is_deleted");

-- CreateIndex
CREATE UNIQUE INDEX "workflow_dictionary_code_g_product_id_i_registry_id_version_key" ON "workflow_dictionary"("code", "g_product_id", "i_registry_id", "version", "is_deleted");

-- CreateIndex
CREATE INDEX "workflow_steps_workflow_dictionary_id_idx" ON "workflow_steps"("workflow_dictionary_id");

-- CreateIndex
CREATE INDEX "workflow_steps_step_type_idx" ON "workflow_steps"("step_type");

-- CreateIndex
CREATE INDEX "workflow_steps_schema_id_idx" ON "workflow_steps"("schema_id");

-- CreateIndex
CREATE INDEX "workflow_steps_step_code_idx" ON "workflow_steps"("step_code");

-- CreateIndex
CREATE INDEX "workflow_steps_step_order_idx" ON "workflow_steps"("step_order");

-- CreateIndex
CREATE INDEX "workflow_steps_is_active_is_deleted_idx" ON "workflow_steps"("is_active", "is_deleted");

-- CreateIndex
CREATE UNIQUE INDEX "workflow_steps_workflow_dictionary_id_step_code_is_deleted_key" ON "workflow_steps"("workflow_dictionary_id", "step_code", "is_deleted");

-- CreateIndex
CREATE INDEX "workflow_step_dependencies_step_id_idx" ON "workflow_step_dependencies"("step_id");

-- CreateIndex
CREATE INDEX "workflow_step_dependencies_depends_on_step_id_idx" ON "workflow_step_dependencies"("depends_on_step_id");

-- CreateIndex
CREATE INDEX "workflow_step_dependencies_dependency_type_idx" ON "workflow_step_dependencies"("dependency_type");

-- CreateIndex
CREATE INDEX "workflow_step_dependencies_is_active_is_deleted_idx" ON "workflow_step_dependencies"("is_active", "is_deleted");

-- CreateIndex
CREATE UNIQUE INDEX "workflow_step_dependencies_step_id_depends_on_step_id_depen_key" ON "workflow_step_dependencies"("step_id", "depends_on_step_id", "dependency_type", "is_deleted");

-- CreateIndex
CREATE INDEX "workflow_bindings_workflow_step_id_idx" ON "workflow_bindings"("workflow_step_id");

-- CreateIndex
CREATE INDEX "workflow_bindings_binding_type_idx" ON "workflow_bindings"("binding_type");

-- CreateIndex
CREATE INDEX "workflow_bindings_binding_id_idx" ON "workflow_bindings"("binding_id");

-- CreateIndex
CREATE INDEX "workflow_bindings_environment_idx" ON "workflow_bindings"("environment");

-- CreateIndex
CREATE INDEX "workflow_bindings_is_active_is_deleted_idx" ON "workflow_bindings"("is_active", "is_deleted");

-- CreateIndex
CREATE UNIQUE INDEX "workflow_bindings_workflow_step_id_binding_type_binding_id__key" ON "workflow_bindings"("workflow_step_id", "binding_type", "binding_id", "environment", "is_deleted");

-- CreateIndex
CREATE INDEX "workflow_step_field_mappings_workflow_step_id_idx" ON "workflow_step_field_mappings"("workflow_step_id");

-- CreateIndex
CREATE INDEX "workflow_step_field_mappings_field_id_idx" ON "workflow_step_field_mappings"("field_id");

-- CreateIndex
CREATE INDEX "workflow_step_field_mappings_direction_idx" ON "workflow_step_field_mappings"("direction");

-- CreateIndex
CREATE INDEX "workflow_step_field_mappings_is_active_is_deleted_idx" ON "workflow_step_field_mappings"("is_active", "is_deleted");

-- CreateIndex
CREATE UNIQUE INDEX "workflow_step_field_mappings_workflow_step_id_field_id_dire_key" ON "workflow_step_field_mappings"("workflow_step_id", "field_id", "direction", "is_deleted");

-- CreateIndex
CREATE INDEX "workflow_instances_workflow_dictionary_id_idx" ON "workflow_instances"("workflow_dictionary_id");

-- CreateIndex
CREATE INDEX "workflow_instances_status_idx" ON "workflow_instances"("status");

-- CreateIndex
CREATE INDEX "workflow_instances_started_at_idx" ON "workflow_instances"("started_at");

-- CreateIndex
CREATE INDEX "workflow_instances_is_active_is_deleted_idx" ON "workflow_instances"("is_active", "is_deleted");

-- CreateIndex
CREATE INDEX "workflow_instances_is_deleted_idx" ON "workflow_instances"("is_deleted");

-- CreateIndex
CREATE INDEX "workflow_instances_entity_type_entity_id_idx" ON "workflow_instances"("entity_type", "entity_id");

-- CreateIndex
CREATE INDEX "workflow_instances_i_registry_id_idx" ON "workflow_instances"("i_registry_id");

-- CreateIndex
CREATE UNIQUE INDEX "workflow_instances_workflow_dictionary_id_instance_key_is_d_key" ON "workflow_instances"("workflow_dictionary_id", "instance_key", "is_deleted");

-- CreateIndex
CREATE UNIQUE INDEX "workflow_instances_entity_type_entity_id_i_registry_id_is_d_key" ON "workflow_instances"("entity_type", "entity_id", "i_registry_id", "is_deleted");

-- CreateIndex
CREATE INDEX "workflow_step_instances_workflow_instance_id_idx" ON "workflow_step_instances"("workflow_instance_id");

-- CreateIndex
CREATE INDEX "workflow_step_instances_workflow_step_id_idx" ON "workflow_step_instances"("workflow_step_id");

-- CreateIndex
CREATE INDEX "workflow_step_instances_status_idx" ON "workflow_step_instances"("status");

-- CreateIndex
CREATE INDEX "workflow_step_instances_is_active_is_deleted_idx" ON "workflow_step_instances"("is_active", "is_deleted");

-- CreateIndex
CREATE UNIQUE INDEX "workflow_step_instances_workflow_instance_id_workflow_step__key" ON "workflow_step_instances"("workflow_instance_id", "workflow_step_id", "is_deleted");

-- AddForeignKey
ALTER TABLE "api_engine_category_relation" ADD CONSTRAINT "api_engine_category_relation_child_category_id_fkey" FOREIGN KEY ("child_category_id") REFERENCES "api_engine_key_value_category"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "api_engine_category_relation" ADD CONSTRAINT "api_engine_category_relation_parent_category_id_fkey" FOREIGN KEY ("parent_category_id") REFERENCES "api_engine_key_value_category"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "api_engine_key_value_store" ADD CONSTRAINT "api_engine_key_value_store_category_id_fkey" FOREIGN KEY ("category_id") REFERENCES "api_engine_key_value_category"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "api_engine_key_value_store" ADD CONSTRAINT "api_engine_key_value_store_parent_key_id_fkey" FOREIGN KEY ("parent_key_id") REFERENCES "api_engine_key_value_store"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "insurer_product_registry" ADD CONSTRAINT "insurer_product_registry_i_registry_id_fkey" FOREIGN KEY ("i_registry_id") REFERENCES "insurer_registry"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "field_dictionary" ADD CONSTRAINT "field_dictionary_data_type_id_fkey" FOREIGN KEY ("data_type_id") REFERENCES "api_engine_key_value_store"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "field_dictionary" ADD CONSTRAINT "field_dictionary_widget_type_id_fkey" FOREIGN KEY ("widget_type_id") REFERENCES "api_engine_key_value_store"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "field_dictionary" ADD CONSTRAINT "field_dictionary_field_category_id_fkey" FOREIGN KEY ("field_category_id") REFERENCES "api_engine_key_value_store"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "field_mappings" ADD CONSTRAINT "field_mappings_field_id_fkey" FOREIGN KEY ("field_id") REFERENCES "field_dictionary"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "field_mappings" ADD CONSTRAINT "field_mappings_i_registry_id_fkey" FOREIGN KEY ("i_registry_id") REFERENCES "insurer_registry"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "field_mappings" ADD CONSTRAINT "field_mappings_api_category_id_fkey" FOREIGN KEY ("api_category_id") REFERENCES "api_engine_key_value_store"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "field_mappings" ADD CONSTRAINT "field_mappings_transform_fn_fkey" FOREIGN KEY ("transform_fn") REFERENCES "transform_fn_dictionary"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "form_blueprints" ADD CONSTRAINT "form_blueprints_api_category_id_fkey" FOREIGN KEY ("api_category_id") REFERENCES "api_engine_key_value_store"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "form_ui_schemas" ADD CONSTRAINT "form_ui_schemas_blueprint_id_fkey" FOREIGN KEY ("blueprint_id") REFERENCES "form_blueprints"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "form_overlays" ADD CONSTRAINT "form_overlays_blueprint_id_fkey" FOREIGN KEY ("blueprint_id") REFERENCES "form_blueprints"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "form_overlays" ADD CONSTRAINT "form_overlays_i_registry_id_fkey" FOREIGN KEY ("i_registry_id") REFERENCES "insurer_registry"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "form_templates" ADD CONSTRAINT "form_templates_blueprint_id_fkey" FOREIGN KEY ("blueprint_id") REFERENCES "form_blueprints"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "form_templates" ADD CONSTRAINT "form_templates_ui_schema_id_fkey" FOREIGN KEY ("ui_schema_id") REFERENCES "form_ui_schemas"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "form_bindings" ADD CONSTRAINT "form_bindings_template_id_fkey" FOREIGN KEY ("template_id") REFERENCES "form_templates"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "form_bindings" ADD CONSTRAINT "form_bindings_i_registry_id_fkey" FOREIGN KEY ("i_registry_id") REFERENCES "insurer_registry"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "schemas" ADD CONSTRAINT "schemas_api_category_id_fkey" FOREIGN KEY ("api_category_id") REFERENCES "api_engine_key_value_store"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "schemas" ADD CONSTRAINT "schemas_schema_type_fkey" FOREIGN KEY ("schema_type") REFERENCES "api_engine_key_value_store"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "schema_versions" ADD CONSTRAINT "schema_versions_schema_id_fkey" FOREIGN KEY ("schema_id") REFERENCES "schemas"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "schema_versions" ADD CONSTRAINT "schema_versions_parent_version_id_fkey" FOREIGN KEY ("parent_version_id") REFERENCES "schema_versions"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "schema_overlays" ADD CONSTRAINT "schema_overlays_base_schema_id_fkey" FOREIGN KEY ("base_schema_id") REFERENCES "schemas"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "schema_overlays" ADD CONSTRAINT "schema_overlays_i_registry_id_fkey" FOREIGN KEY ("i_registry_id") REFERENCES "insurer_registry"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "schema_dependencies" ADD CONSTRAINT "schema_dependencies_schema_id_fkey" FOREIGN KEY ("schema_id") REFERENCES "schemas"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "schema_dependencies" ADD CONSTRAINT "schema_dependencies_depends_on_schema_id_fkey" FOREIGN KEY ("depends_on_schema_id") REFERENCES "schemas"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "schema_bindings" ADD CONSTRAINT "schema_bindings_schema_id_fkey" FOREIGN KEY ("schema_id") REFERENCES "schemas"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "schema_validations" ADD CONSTRAINT "schema_validations_schema_id_fkey" FOREIGN KEY ("schema_id") REFERENCES "schemas"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "schema_changelog" ADD CONSTRAINT "schema_changelog_schema_id_fkey" FOREIGN KEY ("schema_id") REFERENCES "schemas"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "api_registry" ADD CONSTRAINT "api_registry_i_registry_id_fkey" FOREIGN KEY ("i_registry_id") REFERENCES "insurer_registry"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "api_endpoints" ADD CONSTRAINT "api_endpoints_api_registry_id_fkey" FOREIGN KEY ("api_registry_id") REFERENCES "api_registry"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "api_operations" ADD CONSTRAINT "api_operations_api_registry_id_fkey" FOREIGN KEY ("api_registry_id") REFERENCES "api_registry"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "api_operations" ADD CONSTRAINT "api_operations_api_category_id_fkey" FOREIGN KEY ("api_category_id") REFERENCES "api_engine_key_value_store"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "api_operations" ADD CONSTRAINT "api_operations_api_endpoint_id_fkey" FOREIGN KEY ("api_endpoint_id") REFERENCES "api_endpoints"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "workflow_dictionary" ADD CONSTRAINT "workflow_dictionary_i_registry_id_fkey" FOREIGN KEY ("i_registry_id") REFERENCES "insurer_registry"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "workflow_steps" ADD CONSTRAINT "workflow_steps_workflow_dictionary_id_fkey" FOREIGN KEY ("workflow_dictionary_id") REFERENCES "workflow_dictionary"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "workflow_step_dependencies" ADD CONSTRAINT "workflow_step_dependencies_step_id_fkey" FOREIGN KEY ("step_id") REFERENCES "workflow_steps"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "workflow_step_dependencies" ADD CONSTRAINT "workflow_step_dependencies_depends_on_step_id_fkey" FOREIGN KEY ("depends_on_step_id") REFERENCES "workflow_steps"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "workflow_bindings" ADD CONSTRAINT "workflow_bindings_workflow_step_id_fkey" FOREIGN KEY ("workflow_step_id") REFERENCES "workflow_steps"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "workflow_step_field_mappings" ADD CONSTRAINT "workflow_step_field_mappings_workflow_step_id_fkey" FOREIGN KEY ("workflow_step_id") REFERENCES "workflow_steps"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "workflow_step_field_mappings" ADD CONSTRAINT "workflow_step_field_mappings_field_id_fkey" FOREIGN KEY ("field_id") REFERENCES "field_dictionary"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "workflow_instances" ADD CONSTRAINT "workflow_instances_workflow_dictionary_id_fkey" FOREIGN KEY ("workflow_dictionary_id") REFERENCES "workflow_dictionary"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "workflow_step_instances" ADD CONSTRAINT "workflow_step_instances_workflow_instance_id_fkey" FOREIGN KEY ("workflow_instance_id") REFERENCES "workflow_instances"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "workflow_step_instances" ADD CONSTRAINT "workflow_step_instances_workflow_step_id_fkey" FOREIGN KEY ("workflow_step_id") REFERENCES "workflow_steps"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
