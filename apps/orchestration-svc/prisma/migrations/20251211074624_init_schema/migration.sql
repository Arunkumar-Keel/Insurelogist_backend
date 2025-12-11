-- CreateEnum
CREATE TYPE "StepType" AS ENUM ('form', 'api_call', 'decision', 'approval', 'webhook');

-- CreateEnum
CREATE TYPE "WorkflowDependencyType" AS ENUM ('prerequisite', 'conditional', 'parallel_join_all', 'parallel_join_any', 'event_wait', 'webhook_callback', 'approval_gate', 'data_ready', 'sla_timeout', 'error_gate', 'manual_trigger');

-- CreateEnum
CREATE TYPE "BindingType" AS ENUM ('form_template', 'api_operation', 'external_api', 'insurer_registry');

-- CreateEnum
CREATE TYPE "WorkflowStatus" AS ENUM ('running', 'completed', 'failed', 'cancelled', 'paused');

-- CreateEnum
CREATE TYPE "WorkflowStepStatus" AS ENUM ('pending', 'running', 'completed', 'failed', 'skipped', 'cancelled');

-- CreateTable
CREATE TABLE "orchest_key_value_category" (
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

    CONSTRAINT "orchest_key_value_category_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "orchest_category_relation" (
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

    CONSTRAINT "orchest_category_relation_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "orchest_key_value_store" (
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

    CONSTRAINT "orchest_key_value_store_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "workflow_dictionary" (
    "id" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "g_product_id" TEXT NOT NULL,
    "g_sub_product_id" TEXT,
    "i_registry_id" TEXT,
    "workflow_category_id" TEXT,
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
    "step_type_id" TEXT NOT NULL,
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
    "dependency_type_id" TEXT NOT NULL,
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
    "binding_type_id" TEXT NOT NULL,
    "binding_id" TEXT NOT NULL,
    "binding_config" JSONB,
    "environment_id" TEXT NOT NULL,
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
    "data_direction_id" TEXT NOT NULL,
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
CREATE TABLE "entity_type" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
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

    CONSTRAINT "entity_type_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "workflow_instances" (
    "id" TEXT NOT NULL,
    "workflow_dictionary_id" TEXT NOT NULL,
    "instance_key" TEXT,
    "i_registry_id" TEXT,
    "entity_type_id" TEXT,
    "entity_id" TEXT,
    "workflow_status_id" TEXT NOT NULL,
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
    "step_status_id" TEXT NOT NULL,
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

-- CreateTable
CREATE TABLE "insurer_workflow_config" (
    "id" TEXT NOT NULL,
    "i_registry_id" TEXT,
    "workflow_id" TEXT NOT NULL,
    "workflow_step_id" TEXT,
    "config_type" TEXT,
    "config_value" JSONB,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "is_deleted" BOOLEAN NOT NULL DEFAULT false,
    "created_by" TEXT,
    "updated_by" TEXT,
    "deleted_by" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    "deleted_at" TIMESTAMP(3),

    CONSTRAINT "insurer_workflow_config_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "orchest_key_value_category_category_name_key" ON "orchest_key_value_category"("category_name");

-- CreateIndex
CREATE INDEX "orchest_key_value_category_is_active_is_deleted_idx" ON "orchest_key_value_category"("is_active", "is_deleted");

-- CreateIndex
CREATE INDEX "orchest_category_relation_is_active_is_deleted_idx" ON "orchest_category_relation"("is_active", "is_deleted");

-- CreateIndex
CREATE INDEX "orchest_key_value_store_category_id_parent_key_id_idx" ON "orchest_key_value_store"("category_id", "parent_key_id");

-- CreateIndex
CREATE INDEX "orchest_key_value_store_category_id_idx" ON "orchest_key_value_store"("category_id");

-- CreateIndex
CREATE INDEX "orchest_key_value_store_is_active_is_deleted_idx" ON "orchest_key_value_store"("is_active", "is_deleted");

-- CreateIndex
CREATE INDEX "workflow_dictionary_i_registry_id_idx" ON "workflow_dictionary"("i_registry_id");

-- CreateIndex
CREATE INDEX "workflow_dictionary_g_product_id_idx" ON "workflow_dictionary"("g_product_id");

-- CreateIndex
CREATE INDEX "workflow_dictionary_code_idx" ON "workflow_dictionary"("code");

-- CreateIndex
CREATE INDEX "workflow_dictionary_is_active_is_deleted_idx" ON "workflow_dictionary"("is_active", "is_deleted");

-- CreateIndex
CREATE INDEX "workflow_steps_workflow_dictionary_id_idx" ON "workflow_steps"("workflow_dictionary_id");

-- CreateIndex
CREATE INDEX "workflow_steps_step_type_id_idx" ON "workflow_steps"("step_type_id");

-- CreateIndex
CREATE INDEX "workflow_steps_schema_id_idx" ON "workflow_steps"("schema_id");

-- CreateIndex
CREATE INDEX "workflow_steps_step_code_idx" ON "workflow_steps"("step_code");

-- CreateIndex
CREATE INDEX "workflow_steps_step_order_idx" ON "workflow_steps"("step_order");

-- CreateIndex
CREATE INDEX "workflow_steps_is_active_is_deleted_idx" ON "workflow_steps"("is_active", "is_deleted");

-- CreateIndex
CREATE INDEX "workflow_step_dependencies_step_id_idx" ON "workflow_step_dependencies"("step_id");

-- CreateIndex
CREATE INDEX "workflow_step_dependencies_depends_on_step_id_idx" ON "workflow_step_dependencies"("depends_on_step_id");

-- CreateIndex
CREATE INDEX "workflow_step_dependencies_dependency_type_id_idx" ON "workflow_step_dependencies"("dependency_type_id");

-- CreateIndex
CREATE INDEX "workflow_step_dependencies_is_active_is_deleted_idx" ON "workflow_step_dependencies"("is_active", "is_deleted");

-- CreateIndex
CREATE INDEX "workflow_bindings_workflow_step_id_idx" ON "workflow_bindings"("workflow_step_id");

-- CreateIndex
CREATE INDEX "workflow_bindings_binding_type_id_idx" ON "workflow_bindings"("binding_type_id");

-- CreateIndex
CREATE INDEX "workflow_bindings_binding_id_idx" ON "workflow_bindings"("binding_id");

-- CreateIndex
CREATE INDEX "workflow_bindings_environment_id_idx" ON "workflow_bindings"("environment_id");

-- CreateIndex
CREATE INDEX "workflow_bindings_is_active_is_deleted_idx" ON "workflow_bindings"("is_active", "is_deleted");

-- CreateIndex
CREATE INDEX "workflow_step_field_mappings_workflow_step_id_idx" ON "workflow_step_field_mappings"("workflow_step_id");

-- CreateIndex
CREATE INDEX "workflow_step_field_mappings_field_id_idx" ON "workflow_step_field_mappings"("field_id");

-- CreateIndex
CREATE INDEX "workflow_step_field_mappings_data_direction_id_idx" ON "workflow_step_field_mappings"("data_direction_id");

-- CreateIndex
CREATE INDEX "workflow_step_field_mappings_is_active_is_deleted_idx" ON "workflow_step_field_mappings"("is_active", "is_deleted");

-- CreateIndex
CREATE INDEX "entity_type_is_active_idx" ON "entity_type"("is_active");

-- CreateIndex
CREATE INDEX "entity_type_is_deleted_idx" ON "entity_type"("is_deleted");

-- CreateIndex
CREATE INDEX "workflow_instances_workflow_dictionary_id_idx" ON "workflow_instances"("workflow_dictionary_id");

-- CreateIndex
CREATE INDEX "workflow_instances_workflow_status_id_idx" ON "workflow_instances"("workflow_status_id");

-- CreateIndex
CREATE INDEX "workflow_instances_started_at_idx" ON "workflow_instances"("started_at");

-- CreateIndex
CREATE INDEX "workflow_instances_is_active_is_deleted_idx" ON "workflow_instances"("is_active", "is_deleted");

-- CreateIndex
CREATE INDEX "workflow_instances_is_deleted_idx" ON "workflow_instances"("is_deleted");

-- CreateIndex
CREATE INDEX "workflow_instances_entity_type_id_entity_id_idx" ON "workflow_instances"("entity_type_id", "entity_id");

-- CreateIndex
CREATE INDEX "workflow_instances_i_registry_id_idx" ON "workflow_instances"("i_registry_id");

-- CreateIndex
CREATE INDEX "workflow_step_instances_workflow_instance_id_idx" ON "workflow_step_instances"("workflow_instance_id");

-- CreateIndex
CREATE INDEX "workflow_step_instances_workflow_step_id_idx" ON "workflow_step_instances"("workflow_step_id");

-- CreateIndex
CREATE INDEX "workflow_step_instances_step_status_id_idx" ON "workflow_step_instances"("step_status_id");

-- CreateIndex
CREATE INDEX "workflow_step_instances_is_active_is_deleted_idx" ON "workflow_step_instances"("is_active", "is_deleted");

-- CreateIndex
CREATE INDEX "insurer_workflow_config_i_registry_id_workflow_id_idx" ON "insurer_workflow_config"("i_registry_id", "workflow_id");

-- AddForeignKey
ALTER TABLE "orchest_category_relation" ADD CONSTRAINT "orchest_category_relation_child_category_id_fkey" FOREIGN KEY ("child_category_id") REFERENCES "orchest_key_value_category"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "orchest_category_relation" ADD CONSTRAINT "orchest_category_relation_parent_category_id_fkey" FOREIGN KEY ("parent_category_id") REFERENCES "orchest_key_value_category"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "orchest_key_value_store" ADD CONSTRAINT "orchest_key_value_store_category_id_fkey" FOREIGN KEY ("category_id") REFERENCES "orchest_key_value_category"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "orchest_key_value_store" ADD CONSTRAINT "orchest_key_value_store_parent_key_id_fkey" FOREIGN KEY ("parent_key_id") REFERENCES "orchest_key_value_store"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "workflow_dictionary" ADD CONSTRAINT "workflow_dictionary_workflow_category_id_fkey" FOREIGN KEY ("workflow_category_id") REFERENCES "orchest_key_value_store"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "workflow_steps" ADD CONSTRAINT "workflow_steps_workflow_dictionary_id_fkey" FOREIGN KEY ("workflow_dictionary_id") REFERENCES "workflow_dictionary"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "workflow_steps" ADD CONSTRAINT "workflow_steps_step_type_id_fkey" FOREIGN KEY ("step_type_id") REFERENCES "orchest_key_value_store"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "workflow_step_dependencies" ADD CONSTRAINT "workflow_step_dependencies_step_id_fkey" FOREIGN KEY ("step_id") REFERENCES "workflow_steps"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "workflow_step_dependencies" ADD CONSTRAINT "workflow_step_dependencies_depends_on_step_id_fkey" FOREIGN KEY ("depends_on_step_id") REFERENCES "workflow_steps"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "workflow_step_dependencies" ADD CONSTRAINT "workflow_step_dependencies_dependency_type_id_fkey" FOREIGN KEY ("dependency_type_id") REFERENCES "orchest_key_value_store"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "workflow_bindings" ADD CONSTRAINT "workflow_bindings_workflow_step_id_fkey" FOREIGN KEY ("workflow_step_id") REFERENCES "workflow_steps"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "workflow_bindings" ADD CONSTRAINT "workflow_bindings_binding_type_id_fkey" FOREIGN KEY ("binding_type_id") REFERENCES "orchest_key_value_store"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "workflow_bindings" ADD CONSTRAINT "workflow_bindings_environment_id_fkey" FOREIGN KEY ("environment_id") REFERENCES "orchest_key_value_store"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "workflow_step_field_mappings" ADD CONSTRAINT "workflow_step_field_mappings_workflow_step_id_fkey" FOREIGN KEY ("workflow_step_id") REFERENCES "workflow_steps"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "workflow_step_field_mappings" ADD CONSTRAINT "workflow_step_field_mappings_data_direction_id_fkey" FOREIGN KEY ("data_direction_id") REFERENCES "orchest_key_value_store"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "workflow_instances" ADD CONSTRAINT "workflow_instances_workflow_dictionary_id_fkey" FOREIGN KEY ("workflow_dictionary_id") REFERENCES "workflow_dictionary"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "workflow_instances" ADD CONSTRAINT "workflow_instances_entity_type_id_fkey" FOREIGN KEY ("entity_type_id") REFERENCES "entity_type"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "workflow_instances" ADD CONSTRAINT "workflow_instances_workflow_status_id_fkey" FOREIGN KEY ("workflow_status_id") REFERENCES "orchest_key_value_store"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "workflow_step_instances" ADD CONSTRAINT "workflow_step_instances_workflow_instance_id_fkey" FOREIGN KEY ("workflow_instance_id") REFERENCES "workflow_instances"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "workflow_step_instances" ADD CONSTRAINT "workflow_step_instances_workflow_step_id_fkey" FOREIGN KEY ("workflow_step_id") REFERENCES "workflow_steps"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "workflow_step_instances" ADD CONSTRAINT "workflow_step_instances_step_status_id_fkey" FOREIGN KEY ("step_status_id") REFERENCES "orchest_key_value_store"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "insurer_workflow_config" ADD CONSTRAINT "insurer_workflow_config_workflow_id_fkey" FOREIGN KEY ("workflow_id") REFERENCES "workflow_dictionary"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "insurer_workflow_config" ADD CONSTRAINT "insurer_workflow_config_workflow_step_id_fkey" FOREIGN KEY ("workflow_step_id") REFERENCES "workflow_steps"("id") ON DELETE SET NULL ON UPDATE CASCADE;
