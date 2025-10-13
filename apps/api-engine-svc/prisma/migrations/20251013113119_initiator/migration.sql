-- CreateEnum
CREATE TYPE "IntegrationStatus" AS ENUM ('in_progress', 'pending', 'configured', 'failed', 'error');

-- CreateEnum
CREATE TYPE "TransformCategory" AS ENUM ('string', 'date', 'numeric', 'boolean', 'json', 'array', 'object');

-- CreateEnum
CREATE TYPE "DataDirection" AS ENUM ('request', 'response', 'both');

-- CreateEnum
CREATE TYPE "OverlayType" AS ENUM ('add', 'override', 'remove');

-- CreateEnum
CREATE TYPE "CompatibilityMode" AS ENUM ('backward', 'forward', 'full', 'none');

-- CreateEnum
CREATE TYPE "SchemaType" AS ENUM ('request', 'response', 'notification');

-- CreateEnum
CREATE TYPE "DependencyType" AS ENUM ('extends', 'references', 'imports', 'validates_with');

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
CREATE TYPE "BindingType" AS ENUM ('form_template', 'api_operation', 'external_api', 'insurer_registry');

-- CreateEnum
CREATE TYPE "EntityType" AS ENUM ('quote', 'proposal', 'claim', 'policy', 'customer');

-- CreateTable
CREATE TABLE "api_engine_key_value_category" (
    "id" TEXT NOT NULL,
    "category_name" TEXT NOT NULL,
    "description" TEXT,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "deleted" BOOLEAN NOT NULL DEFAULT false,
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
    "active" BOOLEAN NOT NULL DEFAULT true,
    "deleted" BOOLEAN NOT NULL DEFAULT false,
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
    "sort_order" INTEGER NOT NULL DEFAULT 0,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "deleted" BOOLEAN NOT NULL DEFAULT false,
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
    "insurer_id" TEXT NOT NULL,
    "environment_id" TEXT NOT NULL,
    "integration_status" "IntegrationStatus" NOT NULL DEFAULT 'pending',
    "last_checked_at" TIMESTAMP(3),
    "notes" TEXT,
    "onboarded_at" TIMESTAMP(3),
    "active" BOOLEAN NOT NULL DEFAULT true,
    "deleted" BOOLEAN NOT NULL DEFAULT false,
    "created_by" TEXT,
    "updated_by" TEXT,
    "deleted_by" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    "deleted_at" TIMESTAMP(3),

    CONSTRAINT "insurer_registry_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "transform_fn_dictionary" (
    "id" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "category_id" "TransformCategory",
    "sampleInput" JSONB,
    "sampleOutput" JSONB,
    "configSchema" JSONB,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "deleted" BOOLEAN NOT NULL DEFAULT false,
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
    "field_category_id" TEXT,
    "is_required" BOOLEAN NOT NULL DEFAULT false,
    "lob_id" TEXT NOT NULL,
    "description" TEXT,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "deleted" BOOLEAN NOT NULL DEFAULT false,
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
    "insurer_reg_id" TEXT NOT NULL,
    "api_category_id" TEXT,
    "external_field_path" TEXT NOT NULL,
    "data_direction" "DataDirection" NOT NULL,
    "transform_fn" TEXT,
    "mapping_config" JSONB,
    "version" TEXT NOT NULL DEFAULT '0.1',
    "active" BOOLEAN NOT NULL DEFAULT true,
    "deleted" BOOLEAN NOT NULL DEFAULT false,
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
    "lob_id" TEXT NOT NULL,
    "api_category_id" TEXT,
    "version" TEXT NOT NULL,
    "json_schema" JSONB NOT NULL,
    "effective_from" TIMESTAMP(3) NOT NULL,
    "effective_to" TIMESTAMP(3),
    "active" BOOLEAN NOT NULL DEFAULT true,
    "deleted" BOOLEAN NOT NULL DEFAULT false,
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
    "active" BOOLEAN NOT NULL DEFAULT true,
    "deleted" BOOLEAN NOT NULL DEFAULT false,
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
    "insurer_reg_id" TEXT NOT NULL,
    "overlay_schema" JSONB NOT NULL,
    "overlay_ui_schema" JSONB,
    "api_version" TEXT NOT NULL,
    "overlay_type" "OverlayType" NOT NULL,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "deleted" BOOLEAN NOT NULL DEFAULT false,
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
    "display_label" TEXT,
    "description" TEXT,
    "field_keys" TEXT[],
    "lob_id" TEXT NOT NULL,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "deleted" BOOLEAN NOT NULL DEFAULT false,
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
    "name" TEXT NOT NULL,
    "display_label" TEXT NOT NULL,
    "section_ids" TEXT[],
    "validation_rules" JSONB,
    "conditional_logic" JSONB,
    "version" TEXT NOT NULL,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "deleted" BOOLEAN NOT NULL DEFAULT false,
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
    "workflow_step_id" TEXT,
    "insurer_reg_id" TEXT NOT NULL,
    "environment_id" TEXT,
    "binding_key" TEXT NOT NULL,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "deleted" BOOLEAN NOT NULL DEFAULT false,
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
    "lob_id" TEXT NOT NULL,
    "api_category_id" TEXT,
    "schema_type" "SchemaType" NOT NULL,
    "version" TEXT NOT NULL,
    "json_schema" JSONB NOT NULL,
    "compatibility_mode" "CompatibilityMode" NOT NULL DEFAULT 'backward',
    "effective_from" TIMESTAMP(3) NOT NULL,
    "effective_to" TIMESTAMP(3),
    "active" BOOLEAN NOT NULL DEFAULT true,
    "deleted" BOOLEAN NOT NULL DEFAULT false,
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
    "active" BOOLEAN NOT NULL DEFAULT true,
    "deleted" BOOLEAN NOT NULL DEFAULT false,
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
    "insurer_reg_id" TEXT NOT NULL,
    "overlay_name" TEXT NOT NULL,
    "overlay_schema" JSONB NOT NULL,
    "overlay_type" "OverlayType" NOT NULL,
    "api_version" TEXT NOT NULL,
    "priority" INTEGER NOT NULL DEFAULT 0,
    "effective_from" TIMESTAMP(3) NOT NULL,
    "effective_to" TIMESTAMP(3),
    "active" BOOLEAN NOT NULL DEFAULT true,
    "deleted" BOOLEAN NOT NULL DEFAULT false,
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
    "dependency_type" "DependencyType" NOT NULL,
    "version_constraint" TEXT,
    "is_required" BOOLEAN NOT NULL DEFAULT true,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "deleted" BOOLEAN NOT NULL DEFAULT false,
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
    "environment_id" TEXT NOT NULL,
    "version_pinned" TEXT,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "deleted" BOOLEAN NOT NULL DEFAULT false,
    "created_by" TEXT,
    "updated_by" TEXT,
    "deleted_by" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    "deleted_at" TIMESTAMP(3),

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
    "active" BOOLEAN NOT NULL DEFAULT true,
    "deleted" BOOLEAN NOT NULL DEFAULT false,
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
    "changed_by" TEXT NOT NULL,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "deleted" BOOLEAN NOT NULL DEFAULT false,
    "created_by" TEXT,
    "updated_by" TEXT,
    "deleted_by" TEXT,
    "changed_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    "deleted_at" TIMESTAMP(3),

    CONSTRAINT "schema_changelog_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "api_registry" (
    "id" TEXT NOT NULL,
    "insurer_reg_id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "lob_id" TEXT NOT NULL,
    "api_category_id" TEXT,
    "description" TEXT,
    "protocol" "ApiProtocol" NOT NULL,
    "status" "ApiStatus" NOT NULL DEFAULT 'active',
    "active" BOOLEAN NOT NULL DEFAULT true,
    "deleted" BOOLEAN NOT NULL DEFAULT false,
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
    "environment_id" TEXT NOT NULL,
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
    "active" BOOLEAN NOT NULL DEFAULT true,
    "deleted" BOOLEAN NOT NULL DEFAULT false,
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
    "operation_code" TEXT NOT NULL,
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
    "active" BOOLEAN NOT NULL DEFAULT true,
    "deleted" BOOLEAN NOT NULL DEFAULT false,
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
    "lob_id" TEXT NOT NULL,
    "insurer_reg_id" TEXT NOT NULL,
    "description" TEXT,
    "version" TEXT NOT NULL,
    "status" TEXT DEFAULT 'active',
    "effective_from" TIMESTAMP(3),
    "effective_to" TIMESTAMP(3),
    "active" BOOLEAN NOT NULL DEFAULT true,
    "deleted" BOOLEAN NOT NULL DEFAULT false,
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
    "active" BOOLEAN NOT NULL DEFAULT true,
    "deleted" BOOLEAN NOT NULL DEFAULT false,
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
    "dependency_type" TEXT NOT NULL,
    "condition_expression" TEXT,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "deleted" BOOLEAN NOT NULL DEFAULT false,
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
    "environment" TEXT,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "deleted" BOOLEAN NOT NULL DEFAULT false,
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
    "active" BOOLEAN NOT NULL DEFAULT true,
    "deleted" BOOLEAN NOT NULL DEFAULT false,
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
    "insurer_reg_id" TEXT,
    "entity_type" "EntityType",
    "entity_id" TEXT,
    "status" TEXT NOT NULL DEFAULT 'running',
    "started_by" TEXT,
    "started_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "completed_at" TIMESTAMP(3),
    "error_message" TEXT,
    "context_data" JSONB,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "deleted" BOOLEAN NOT NULL DEFAULT false,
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
    "step_id" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'pending',
    "input_data" JSONB,
    "output_data" JSONB,
    "error_message" TEXT,
    "retry_count" INTEGER NOT NULL DEFAULT 0,
    "started_at" TIMESTAMP(3),
    "completed_at" TIMESTAMP(3),
    "active" BOOLEAN NOT NULL DEFAULT true,
    "deleted" BOOLEAN NOT NULL DEFAULT false,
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
CREATE INDEX "idx_akvc_is_active_deleted" ON "api_engine_key_value_category"("active", "deleted");

-- CreateIndex
CREATE INDEX "idx_api_cat_relation_child" ON "api_engine_category_relation"("child_category_id");

-- CreateIndex
CREATE INDEX "idx_api_cat_relation_parent" ON "api_engine_category_relation"("parent_category_id");

-- CreateIndex
CREATE INDEX "idx_akvcrel_is_active_deleted" ON "api_engine_category_relation"("active", "deleted");

-- CreateIndex
CREATE UNIQUE INDEX "api_engine_category_relation_child_category_id_parent_categ_key" ON "api_engine_category_relation"("child_category_id", "parent_category_id");

-- CreateIndex
CREATE INDEX "idx_api_kvs_hierarchy" ON "api_engine_key_value_store"("category_id", "parent_key_id", "sort_order");

-- CreateIndex
CREATE INDEX "idx_kvs_api_category_order" ON "api_engine_key_value_store"("category_id", "sort_order");

-- CreateIndex
CREATE INDEX "idx_api_kvs_is_active_deleted" ON "api_engine_key_value_store"("active", "deleted");

-- CreateIndex
CREATE UNIQUE INDEX "api_engine_key_value_store_category_id_key_name_key" ON "api_engine_key_value_store"("category_id", "key_name");

-- CreateIndex
CREATE INDEX "idx_insurer_registry_insurer" ON "insurer_registry"("insurer_id");

-- CreateIndex
CREATE INDEX "idx_insurer_registry_environment" ON "insurer_registry"("environment_id");

-- CreateIndex
CREATE INDEX "idx_ins_reg_is_active_deleted" ON "insurer_registry"("active", "deleted");

-- CreateIndex
CREATE UNIQUE INDEX "insurer_registry_insurer_id_environment_id_key" ON "insurer_registry"("insurer_id", "environment_id");

-- CreateIndex
CREATE UNIQUE INDEX "transform_fn_dictionary_code_key" ON "transform_fn_dictionary"("code");

-- CreateIndex
CREATE INDEX "idx_transform_fn_category" ON "transform_fn_dictionary"("category_id");

-- CreateIndex
CREATE INDEX "idx_trnsfn_dict_is_active_deleted" ON "transform_fn_dictionary"("active", "deleted");

-- CreateIndex
CREATE INDEX "idx_field_lob" ON "field_dictionary"("lob_id");

-- CreateIndex
CREATE INDEX "idx_field_category" ON "field_dictionary"("field_category_id");

-- CreateIndex
CREATE INDEX "idx_field_data_type" ON "field_dictionary"("data_type_id");

-- CreateIndex
CREATE INDEX "idx_field_widget_type" ON "field_dictionary"("widget_type_id");

-- CreateIndex
CREATE INDEX "idx_field_dict_is_active_deleted" ON "field_dictionary"("active", "deleted");

-- CreateIndex
CREATE UNIQUE INDEX "field_dictionary_name_lob_id_field_category_id_key" ON "field_dictionary"("name", "lob_id", "field_category_id");

-- CreateIndex
CREATE INDEX "idx_field_mapping_field" ON "field_mappings"("field_id");

-- CreateIndex
CREATE INDEX "idx_field_mapping_insurer" ON "field_mappings"("insurer_reg_id");

-- CreateIndex
CREATE INDEX "idx_field_mapping_api_operation" ON "field_mappings"("api_category_id");

-- CreateIndex
CREATE INDEX "idx_field_mapping_transform_fn" ON "field_mappings"("transform_fn");

-- CreateIndex
CREATE INDEX "idx_field_mapping_direction" ON "field_mappings"("data_direction");

-- CreateIndex
CREATE INDEX "idx_field_map_field_active_deleted" ON "field_mappings"("field_id", "active", "deleted");

-- CreateIndex
CREATE UNIQUE INDEX "field_mappings_field_id_insurer_reg_id_api_category_id_vers_key" ON "field_mappings"("field_id", "insurer_reg_id", "api_category_id", "version", "data_direction");

-- CreateIndex
CREATE INDEX "idx_form_blueprint_active_deleted" ON "form_blueprints"("active", "deleted");

-- CreateIndex
CREATE UNIQUE INDEX "form_blueprints_lob_id_api_category_id_version_key" ON "form_blueprints"("lob_id", "api_category_id", "version");

-- CreateIndex
CREATE INDEX "idx_form_ui_schema_blueprint_active_deleted" ON "form_ui_schemas"("blueprint_id", "active", "deleted");

-- CreateIndex
CREATE INDEX "idx_form_ui_schema_status" ON "form_ui_schemas"("active", "deleted");

-- CreateIndex
CREATE UNIQUE INDEX "form_ui_schemas_blueprint_id_version_key" ON "form_ui_schemas"("blueprint_id", "version");

-- CreateIndex
CREATE INDEX "idx_form_overlay_blueprint_insurer_active" ON "form_overlays"("blueprint_id", "insurer_reg_id", "active", "deleted");

-- CreateIndex
CREATE INDEX "idx_form_overlay_active_deleted" ON "form_overlays"("active", "deleted");

-- CreateIndex
CREATE UNIQUE INDEX "form_overlays_blueprint_id_insurer_reg_id_api_version_key" ON "form_overlays"("blueprint_id", "insurer_reg_id", "api_version");

-- CreateIndex
CREATE INDEX "idx_form_sections_lob_status" ON "form_sections"("lob_id", "active", "deleted");

-- CreateIndex
CREATE INDEX "idx_form_sections_status" ON "form_sections"("active", "deleted");

-- CreateIndex
CREATE UNIQUE INDEX "form_sections_name_lob_id_key" ON "form_sections"("name", "lob_id");

-- CreateIndex
CREATE INDEX "idx_form_template_blueprint_status" ON "form_templates"("blueprint_id", "active", "deleted");

-- CreateIndex
CREATE INDEX "idx_form_template_status" ON "form_templates"("active", "deleted");

-- CreateIndex
CREATE UNIQUE INDEX "form_templates_blueprint_id_name_version_key" ON "form_templates"("blueprint_id", "name", "version");

-- CreateIndex
CREATE INDEX "idx_form_binding_template_insurer_env_status" ON "form_bindings"("template_id", "insurer_reg_id", "environment_id", "active", "deleted");

-- CreateIndex
CREATE INDEX "idx_form_binding_status" ON "form_bindings"("active", "deleted");

-- CreateIndex
CREATE UNIQUE INDEX "form_bindings_template_id_binding_key_insurer_reg_id_enviro_key" ON "form_bindings"("template_id", "binding_key", "insurer_reg_id", "environment_id");

-- CreateIndex
CREATE INDEX "idx_schemas_lob_operation" ON "schemas"("lob_id", "api_category_id");

-- CreateIndex
CREATE INDEX "idx_schemas_status_effective" ON "schemas"("active", "deleted", "effective_from");

-- CreateIndex
CREATE UNIQUE INDEX "uq_schemas_name_lob_operation_type_version" ON "schemas"("name", "lob_id", "api_category_id", "schema_type", "version");

-- CreateIndex
CREATE INDEX "idx_schema_versions_schema_id" ON "schema_versions"("schema_id");

-- CreateIndex
CREATE UNIQUE INDEX "uq_schema_versions_schema_version" ON "schema_versions"("schema_id", "version");

-- CreateIndex
CREATE INDEX "idx_schema_overlays_insurer_id" ON "schema_overlays"("insurer_reg_id");

-- CreateIndex
CREATE INDEX "idx_schema_overlays_status_effective" ON "schema_overlays"("active", "deleted", "effective_from");

-- CreateIndex
CREATE UNIQUE INDEX "schema_overlays_base_schema_id_insurer_reg_id_overlay_name__key" ON "schema_overlays"("base_schema_id", "insurer_reg_id", "overlay_name", "api_version");

-- CreateIndex
CREATE INDEX "idx_schema_dependencies_depends_on" ON "schema_dependencies"("depends_on_schema_id");

-- CreateIndex
CREATE UNIQUE INDEX "schema_dependencies_schema_id_depends_on_schema_id_dependen_key" ON "schema_dependencies"("schema_id", "depends_on_schema_id", "dependency_type");

-- CreateIndex
CREATE INDEX "idx_schema_bindings_target" ON "schema_bindings"("binding_target_id");

-- CreateIndex
CREATE INDEX "idx_schema_bindings_environment" ON "schema_bindings"("environment_id");

-- CreateIndex
CREATE UNIQUE INDEX "schema_bindings_schema_id_binding_context_binding_target_id_key" ON "schema_bindings"("schema_id", "binding_context", "binding_target_id", "environment_id");

-- CreateIndex
CREATE INDEX "idx_schema_validations_type_status" ON "schema_validations"("schema_id", "validation_type", "validation_status");

-- CreateIndex
CREATE INDEX "idx_schema_changelog_schema_change_type" ON "schema_changelog"("schema_id", "change_type");

-- CreateIndex
CREATE INDEX "idx_api_registry_insurer" ON "api_registry"("insurer_reg_id");

-- CreateIndex
CREATE INDEX "idx_api_registry_status" ON "api_registry"("active", "deleted");

-- CreateIndex
CREATE UNIQUE INDEX "uq_api_registry_insurer_code_protocol_category" ON "api_registry"("insurer_reg_id", "code", "protocol");

-- CreateIndex
CREATE INDEX "idx_api_endpoints_environment" ON "api_endpoints"("environment_id");

-- CreateIndex
CREATE INDEX "idx_api_endpoints_status" ON "api_endpoints"("active", "deleted");

-- CreateIndex
CREATE UNIQUE INDEX "uq_api_endpoints_registry_env_protocol" ON "api_endpoints"("api_registry_id", "environment_id", "protocol");

-- CreateIndex
CREATE INDEX "idx_api_operations_code" ON "api_operations"("operation_code");

-- CreateIndex
CREATE INDEX "idx_api_operations_status" ON "api_operations"("active", "deleted");

-- CreateIndex
CREATE UNIQUE INDEX "uq_api_operations_registry_code_protocol_version" ON "api_operations"("api_registry_id", "operation_code", "protocol", "version");

-- CreateIndex
CREATE INDEX "idx_workflow_definitions_status" ON "workflow_dictionary"("active", "deleted");

-- CreateIndex
CREATE UNIQUE INDEX "uq_workflow_definitions_code_product_insurer_version" ON "workflow_dictionary"("code", "lob_id", "insurer_reg_id", "version");

-- CreateIndex
CREATE INDEX "idx_workflow_steps_status" ON "workflow_steps"("active", "deleted");

-- CreateIndex
CREATE UNIQUE INDEX "uq_workflow_steps_definition_code" ON "workflow_steps"("workflow_dictionary_id", "step_code");

-- CreateIndex
CREATE INDEX "idx_workflow_step_dependencies_status" ON "workflow_step_dependencies"("active", "deleted");

-- CreateIndex
CREATE UNIQUE INDEX "uq_workflow_step_dependencies_combination" ON "workflow_step_dependencies"("step_id", "depends_on_step_id", "dependency_type");

-- CreateIndex
CREATE INDEX "idx_workflow_bindings_status" ON "workflow_bindings"("active", "deleted");

-- CreateIndex
CREATE UNIQUE INDEX "uq_workflow_bindings_step_type_id_env" ON "workflow_bindings"("workflow_step_id", "binding_type", "binding_id", "environment");

-- CreateIndex
CREATE INDEX "idx_workflow_step_field_mappings_status" ON "workflow_step_field_mappings"("active", "deleted");

-- CreateIndex
CREATE UNIQUE INDEX "uq_workflow_step_field_mappings_step_field_direction" ON "workflow_step_field_mappings"("workflow_step_id", "field_id", "direction");

-- CreateIndex
CREATE INDEX "idx_workflow_instances_status" ON "workflow_instances"("active", "deleted");

-- CreateIndex
CREATE INDEX "idx_workflow_step_instances_status" ON "workflow_step_instances"("active", "deleted");

-- AddForeignKey
ALTER TABLE "api_engine_category_relation" ADD CONSTRAINT "api_engine_category_relation_child_category_id_fkey" FOREIGN KEY ("child_category_id") REFERENCES "api_engine_key_value_category"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "api_engine_category_relation" ADD CONSTRAINT "api_engine_category_relation_parent_category_id_fkey" FOREIGN KEY ("parent_category_id") REFERENCES "api_engine_key_value_category"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "api_engine_key_value_store" ADD CONSTRAINT "api_engine_key_value_store_category_id_fkey" FOREIGN KEY ("category_id") REFERENCES "api_engine_key_value_category"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "api_engine_key_value_store" ADD CONSTRAINT "api_engine_key_value_store_parent_key_id_fkey" FOREIGN KEY ("parent_key_id") REFERENCES "api_engine_key_value_store"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "insurer_registry" ADD CONSTRAINT "insurer_registry_environment_id_fkey" FOREIGN KEY ("environment_id") REFERENCES "api_engine_key_value_store"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "field_dictionary" ADD CONSTRAINT "field_dictionary_data_type_id_fkey" FOREIGN KEY ("data_type_id") REFERENCES "api_engine_key_value_store"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "field_dictionary" ADD CONSTRAINT "field_dictionary_widget_type_id_fkey" FOREIGN KEY ("widget_type_id") REFERENCES "api_engine_key_value_store"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "field_dictionary" ADD CONSTRAINT "field_dictionary_field_category_id_fkey" FOREIGN KEY ("field_category_id") REFERENCES "api_engine_key_value_store"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "field_mappings" ADD CONSTRAINT "field_mappings_field_id_fkey" FOREIGN KEY ("field_id") REFERENCES "field_dictionary"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "field_mappings" ADD CONSTRAINT "field_mappings_insurer_reg_id_fkey" FOREIGN KEY ("insurer_reg_id") REFERENCES "insurer_registry"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "field_mappings" ADD CONSTRAINT "field_mappings_api_category_id_fkey" FOREIGN KEY ("api_category_id") REFERENCES "api_engine_key_value_store"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "field_mappings" ADD CONSTRAINT "field_mappings_transform_fn_fkey" FOREIGN KEY ("transform_fn") REFERENCES "transform_fn_dictionary"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "form_blueprints" ADD CONSTRAINT "form_blueprints_api_category_id_fkey" FOREIGN KEY ("api_category_id") REFERENCES "api_engine_key_value_store"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "form_ui_schemas" ADD CONSTRAINT "form_ui_schemas_blueprint_id_fkey" FOREIGN KEY ("blueprint_id") REFERENCES "form_blueprints"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "form_overlays" ADD CONSTRAINT "form_overlays_blueprint_id_fkey" FOREIGN KEY ("blueprint_id") REFERENCES "form_blueprints"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "form_overlays" ADD CONSTRAINT "form_overlays_insurer_reg_id_fkey" FOREIGN KEY ("insurer_reg_id") REFERENCES "insurer_registry"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "form_templates" ADD CONSTRAINT "form_templates_blueprint_id_fkey" FOREIGN KEY ("blueprint_id") REFERENCES "form_blueprints"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "form_templates" ADD CONSTRAINT "form_templates_ui_schema_id_fkey" FOREIGN KEY ("ui_schema_id") REFERENCES "form_ui_schemas"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "form_bindings" ADD CONSTRAINT "form_bindings_template_id_fkey" FOREIGN KEY ("template_id") REFERENCES "form_templates"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "form_bindings" ADD CONSTRAINT "form_bindings_insurer_reg_id_fkey" FOREIGN KEY ("insurer_reg_id") REFERENCES "insurer_registry"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "form_bindings" ADD CONSTRAINT "form_bindings_environment_id_fkey" FOREIGN KEY ("environment_id") REFERENCES "api_engine_key_value_store"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "schemas" ADD CONSTRAINT "schemas_api_category_id_fkey" FOREIGN KEY ("api_category_id") REFERENCES "api_engine_key_value_store"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "schema_versions" ADD CONSTRAINT "schema_versions_schema_id_fkey" FOREIGN KEY ("schema_id") REFERENCES "schemas"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "schema_versions" ADD CONSTRAINT "schema_versions_parent_version_id_fkey" FOREIGN KEY ("parent_version_id") REFERENCES "schema_versions"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "schema_overlays" ADD CONSTRAINT "schema_overlays_base_schema_id_fkey" FOREIGN KEY ("base_schema_id") REFERENCES "schemas"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "schema_overlays" ADD CONSTRAINT "schema_overlays_insurer_reg_id_fkey" FOREIGN KEY ("insurer_reg_id") REFERENCES "insurer_registry"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "schema_dependencies" ADD CONSTRAINT "schema_dependencies_schema_id_fkey" FOREIGN KEY ("schema_id") REFERENCES "schemas"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "schema_dependencies" ADD CONSTRAINT "schema_dependencies_depends_on_schema_id_fkey" FOREIGN KEY ("depends_on_schema_id") REFERENCES "schemas"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "schema_bindings" ADD CONSTRAINT "schema_bindings_schema_id_fkey" FOREIGN KEY ("schema_id") REFERENCES "schemas"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "schema_bindings" ADD CONSTRAINT "schema_bindings_environment_id_fkey" FOREIGN KEY ("environment_id") REFERENCES "api_engine_key_value_store"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "schema_validations" ADD CONSTRAINT "schema_validations_schema_id_fkey" FOREIGN KEY ("schema_id") REFERENCES "schemas"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "schema_changelog" ADD CONSTRAINT "schema_changelog_schema_id_fkey" FOREIGN KEY ("schema_id") REFERENCES "schemas"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "api_registry" ADD CONSTRAINT "api_registry_insurer_reg_id_fkey" FOREIGN KEY ("insurer_reg_id") REFERENCES "insurer_registry"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "api_registry" ADD CONSTRAINT "api_registry_api_category_id_fkey" FOREIGN KEY ("api_category_id") REFERENCES "api_engine_key_value_store"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "api_endpoints" ADD CONSTRAINT "api_endpoints_api_registry_id_fkey" FOREIGN KEY ("api_registry_id") REFERENCES "api_registry"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "api_endpoints" ADD CONSTRAINT "api_endpoints_environment_id_fkey" FOREIGN KEY ("environment_id") REFERENCES "api_engine_key_value_store"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "api_operations" ADD CONSTRAINT "api_operations_api_registry_id_fkey" FOREIGN KEY ("api_registry_id") REFERENCES "api_registry"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "workflow_dictionary" ADD CONSTRAINT "workflow_dictionary_insurer_reg_id_fkey" FOREIGN KEY ("insurer_reg_id") REFERENCES "insurer_registry"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "workflow_steps" ADD CONSTRAINT "workflow_steps_workflow_dictionary_id_fkey" FOREIGN KEY ("workflow_dictionary_id") REFERENCES "workflow_dictionary"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "workflow_step_dependencies" ADD CONSTRAINT "workflow_step_dependencies_step_id_fkey" FOREIGN KEY ("step_id") REFERENCES "workflow_steps"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "workflow_step_dependencies" ADD CONSTRAINT "workflow_step_dependencies_depends_on_step_id_fkey" FOREIGN KEY ("depends_on_step_id") REFERENCES "workflow_steps"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "workflow_bindings" ADD CONSTRAINT "workflow_bindings_workflow_step_id_fkey" FOREIGN KEY ("workflow_step_id") REFERENCES "workflow_steps"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "workflow_step_field_mappings" ADD CONSTRAINT "workflow_step_field_mappings_workflow_step_id_fkey" FOREIGN KEY ("workflow_step_id") REFERENCES "workflow_steps"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "workflow_instances" ADD CONSTRAINT "workflow_instances_workflow_dictionary_id_fkey" FOREIGN KEY ("workflow_dictionary_id") REFERENCES "workflow_dictionary"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "workflow_step_instances" ADD CONSTRAINT "workflow_step_instances_workflow_instance_id_fkey" FOREIGN KEY ("workflow_instance_id") REFERENCES "workflow_instances"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "workflow_step_instances" ADD CONSTRAINT "workflow_step_instances_step_id_fkey" FOREIGN KEY ("step_id") REFERENCES "workflow_steps"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
