/*
  Warnings:

  - You are about to drop the column `auth_type` on the `api_endpoints` table. All the data in the column will be lost.
  - You are about to drop the column `environment` on the `api_endpoints` table. All the data in the column will be lost.
  - You are about to drop the column `protocol` on the `api_endpoints` table. All the data in the column will be lost.
  - You are about to drop the column `graphql_operation_type` on the `api_operations` table. All the data in the column will be lost.
  - You are about to drop the column `http_method` on the `api_operations` table. All the data in the column will be lost.
  - You are about to drop the column `protocol` on the `api_operations` table. All the data in the column will be lost.
  - You are about to drop the column `status` on the `api_registry` table. All the data in the column will be lost.
  - You are about to drop the column `data_direction` on the `field_mappings` table. All the data in the column will be lost.
  - You are about to drop the column `overlay_type` on the `form_overlays` table. All the data in the column will be lost.
  - You are about to drop the column `environment` on the `insurer_product_registry_env` table. All the data in the column will be lost.
  - You are about to drop the column `integration_status` on the `insurer_product_registry_env` table. All the data in the column will be lost.
  - You are about to drop the column `binding_context` on the `schema_bindings` table. All the data in the column will be lost.
  - You are about to drop the column `binding_target_type` on the `schema_bindings` table. All the data in the column will be lost.
  - You are about to drop the column `environment` on the `schema_bindings` table. All the data in the column will be lost.
  - You are about to drop the column `change_type` on the `schema_changelog` table. All the data in the column will be lost.
  - You are about to drop the column `dependency_type` on the `schema_dependencies` table. All the data in the column will be lost.
  - You are about to drop the column `overlay_type` on the `schema_overlays` table. All the data in the column will be lost.
  - You are about to drop the column `validation_status` on the `schema_validations` table. All the data in the column will be lost.
  - You are about to drop the column `validation_type` on the `schema_validations` table. All the data in the column will be lost.
  - You are about to drop the column `compatibility_mode` on the `schemas` table. All the data in the column will be lost.
  - You are about to drop the column `category_id` on the `transform_fn_dictionary` table. All the data in the column will be lost.
  - You are about to drop the column `binding_type` on the `workflow_bindings` table. All the data in the column will be lost.
  - You are about to drop the column `environment` on the `workflow_bindings` table. All the data in the column will be lost.
  - You are about to drop the column `entity_type` on the `workflow_instances` table. All the data in the column will be lost.
  - You are about to drop the column `status` on the `workflow_instances` table. All the data in the column will be lost.
  - You are about to drop the column `dependency_type` on the `workflow_step_dependencies` table. All the data in the column will be lost.
  - You are about to drop the column `direction` on the `workflow_step_field_mappings` table. All the data in the column will be lost.
  - You are about to drop the column `status` on the `workflow_step_instances` table. All the data in the column will be lost.
  - You are about to drop the column `step_type` on the `workflow_steps` table. All the data in the column will be lost.
  - Added the required column `environment_id` to the `api_endpoints` table without a default value. This is not possible if the table is not empty.
  - Added the required column `protocol_id` to the `api_endpoints` table without a default value. This is not possible if the table is not empty.
  - Added the required column `protocol_id` to the `api_operations` table without a default value. This is not possible if the table is not empty.
  - Added the required column `api_status_id` to the `api_registry` table without a default value. This is not possible if the table is not empty.
  - Added the required column `data_direction_id` to the `field_mappings` table without a default value. This is not possible if the table is not empty.
  - Added the required column `overlay_type_id` to the `form_overlays` table without a default value. This is not possible if the table is not empty.
  - Added the required column `environment_id` to the `insurer_product_registry_env` table without a default value. This is not possible if the table is not empty.
  - Added the required column `integration_status_id` to the `insurer_product_registry_env` table without a default value. This is not possible if the table is not empty.
  - Added the required column `binding_context_id` to the `schema_bindings` table without a default value. This is not possible if the table is not empty.
  - Added the required column `binding_target_type_id` to the `schema_bindings` table without a default value. This is not possible if the table is not empty.
  - Added the required column `environment_id` to the `schema_bindings` table without a default value. This is not possible if the table is not empty.
  - Added the required column `change_type_id` to the `schema_changelog` table without a default value. This is not possible if the table is not empty.
  - Added the required column `dependency_type_id` to the `schema_dependencies` table without a default value. This is not possible if the table is not empty.
  - Added the required column `overlay_type_id` to the `schema_overlays` table without a default value. This is not possible if the table is not empty.
  - Added the required column `validation_status_id` to the `schema_validations` table without a default value. This is not possible if the table is not empty.
  - Added the required column `validation_type_id` to the `schema_validations` table without a default value. This is not possible if the table is not empty.
  - Added the required column `category` to the `transform_fn_dictionary` table without a default value. This is not possible if the table is not empty.
  - Added the required column `binding_type_id` to the `workflow_bindings` table without a default value. This is not possible if the table is not empty.
  - Added the required column `environment_id` to the `workflow_bindings` table without a default value. This is not possible if the table is not empty.
  - Added the required column `workflow_status_id` to the `workflow_instances` table without a default value. This is not possible if the table is not empty.
  - Added the required column `dependency_type_id` to the `workflow_step_dependencies` table without a default value. This is not possible if the table is not empty.
  - Added the required column `data_direction_id` to the `workflow_step_field_mappings` table without a default value. This is not possible if the table is not empty.
  - Added the required column `status_id` to the `workflow_step_instances` table without a default value. This is not possible if the table is not empty.
  - Added the required column `step_type_id` to the `workflow_steps` table without a default value. This is not possible if the table is not empty.

*/
-- DropIndex
DROP INDEX "public"."api_endpoints_environment_idx";

-- DropIndex
DROP INDEX "public"."field_mappings_data_direction_idx";

-- DropIndex
DROP INDEX "public"."insurer_product_registry_env_environment_idx";

-- DropIndex
DROP INDEX "public"."insurer_product_registry_env_integration_status_idx";

-- DropIndex
DROP INDEX "public"."schema_bindings_environment_idx";

-- DropIndex
DROP INDEX "public"."schema_dependencies_dependency_type_idx";

-- DropIndex
DROP INDEX "public"."schema_validations_validation_status_idx";

-- DropIndex
DROP INDEX "public"."schema_validations_validation_type_idx";

-- DropIndex
DROP INDEX "public"."transform_fn_dictionary_category_id_idx";

-- DropIndex
DROP INDEX "public"."workflow_bindings_binding_type_idx";

-- DropIndex
DROP INDEX "public"."workflow_bindings_environment_idx";

-- DropIndex
DROP INDEX "public"."workflow_instances_entity_type_entity_id_idx";

-- DropIndex
DROP INDEX "public"."workflow_instances_status_idx";

-- DropIndex
DROP INDEX "public"."workflow_step_dependencies_dependency_type_idx";

-- DropIndex
DROP INDEX "public"."workflow_step_field_mappings_direction_idx";

-- DropIndex
DROP INDEX "public"."workflow_step_instances_status_idx";

-- DropIndex
DROP INDEX "public"."workflow_steps_step_type_idx";

-- AlterTable
ALTER TABLE "api_endpoints" DROP COLUMN "auth_type",
DROP COLUMN "environment",
DROP COLUMN "protocol",
ADD COLUMN     "auth_type_id" TEXT,
ADD COLUMN     "environment_id" TEXT NOT NULL,
ADD COLUMN     "protocol_id" TEXT NOT NULL;

-- AlterTable
ALTER TABLE "api_operations" DROP COLUMN "graphql_operation_type",
DROP COLUMN "http_method",
DROP COLUMN "protocol",
ADD COLUMN     "graphql_operation_type_id" TEXT,
ADD COLUMN     "http_method_id" TEXT,
ADD COLUMN     "protocol_id" TEXT NOT NULL;

-- AlterTable
ALTER TABLE "api_registry" DROP COLUMN "status",
ADD COLUMN     "api_status_id" TEXT NOT NULL;

-- AlterTable
ALTER TABLE "field_mappings" DROP COLUMN "data_direction",
ADD COLUMN     "data_direction_id" TEXT NOT NULL;

-- AlterTable
ALTER TABLE "form_overlays" DROP COLUMN "overlay_type",
ADD COLUMN     "overlay_type_id" TEXT NOT NULL;

-- AlterTable
ALTER TABLE "insurer_product_registry_env" DROP COLUMN "environment",
DROP COLUMN "integration_status",
ADD COLUMN     "environment_id" TEXT NOT NULL,
ADD COLUMN     "integration_status_id" TEXT NOT NULL;

-- AlterTable
ALTER TABLE "schema_bindings" DROP COLUMN "binding_context",
DROP COLUMN "binding_target_type",
DROP COLUMN "environment",
ADD COLUMN     "binding_context_id" TEXT NOT NULL,
ADD COLUMN     "binding_target_type_id" TEXT NOT NULL,
ADD COLUMN     "environment_id" TEXT NOT NULL;

-- AlterTable
ALTER TABLE "schema_changelog" DROP COLUMN "change_type",
ADD COLUMN     "change_type_id" TEXT NOT NULL;

-- AlterTable
ALTER TABLE "schema_dependencies" DROP COLUMN "dependency_type",
ADD COLUMN     "dependency_type_id" TEXT NOT NULL;

-- AlterTable
ALTER TABLE "schema_overlays" DROP COLUMN "overlay_type",
ADD COLUMN     "overlay_type_id" TEXT NOT NULL;

-- AlterTable
ALTER TABLE "schema_validations" DROP COLUMN "validation_status",
DROP COLUMN "validation_type",
ADD COLUMN     "validation_status_id" TEXT NOT NULL,
ADD COLUMN     "validation_type_id" TEXT NOT NULL;

-- AlterTable
ALTER TABLE "schemas" DROP COLUMN "compatibility_mode",
ADD COLUMN     "compatibility_mode_id" TEXT;

-- AlterTable
ALTER TABLE "transform_fn_dictionary" DROP COLUMN "category_id",
ADD COLUMN     "category" "TransformFnCategory" NOT NULL;

-- AlterTable
ALTER TABLE "workflow_bindings" DROP COLUMN "binding_type",
DROP COLUMN "environment",
ADD COLUMN     "binding_type_id" TEXT NOT NULL,
ADD COLUMN     "environment_id" TEXT NOT NULL;

-- AlterTable
ALTER TABLE "workflow_instances" DROP COLUMN "entity_type",
DROP COLUMN "status",
ADD COLUMN     "entity_type_id" TEXT,
ADD COLUMN     "workflow_status_id" TEXT NOT NULL;

-- AlterTable
ALTER TABLE "workflow_step_dependencies" DROP COLUMN "dependency_type",
ADD COLUMN     "dependency_type_id" TEXT NOT NULL;

-- AlterTable
ALTER TABLE "workflow_step_field_mappings" DROP COLUMN "direction",
ADD COLUMN     "data_direction_id" TEXT NOT NULL;

-- AlterTable
ALTER TABLE "workflow_step_instances" DROP COLUMN "status",
ADD COLUMN     "status_id" TEXT NOT NULL;

-- AlterTable
ALTER TABLE "workflow_steps" DROP COLUMN "step_type",
ADD COLUMN     "step_type_id" TEXT NOT NULL;

-- CreateIndex
CREATE INDEX "api_endpoints_environment_id_idx" ON "api_endpoints"("environment_id");

-- CreateIndex
CREATE INDEX "field_mappings_data_direction_id_idx" ON "field_mappings"("data_direction_id");

-- CreateIndex
CREATE INDEX "insurer_product_registry_env_environment_id_idx" ON "insurer_product_registry_env"("environment_id");

-- CreateIndex
CREATE INDEX "insurer_product_registry_env_integration_status_id_idx" ON "insurer_product_registry_env"("integration_status_id");

-- CreateIndex
CREATE INDEX "schema_bindings_environment_id_idx" ON "schema_bindings"("environment_id");

-- CreateIndex
CREATE INDEX "schema_dependencies_dependency_type_id_idx" ON "schema_dependencies"("dependency_type_id");

-- CreateIndex
CREATE INDEX "schema_validations_validation_type_id_idx" ON "schema_validations"("validation_type_id");

-- CreateIndex
CREATE INDEX "schema_validations_validation_status_id_idx" ON "schema_validations"("validation_status_id");

-- CreateIndex
CREATE INDEX "transform_fn_dictionary_category_idx" ON "transform_fn_dictionary"("category");

-- CreateIndex
CREATE INDEX "workflow_bindings_binding_type_id_idx" ON "workflow_bindings"("binding_type_id");

-- CreateIndex
CREATE INDEX "workflow_bindings_environment_id_idx" ON "workflow_bindings"("environment_id");

-- CreateIndex
CREATE INDEX "workflow_instances_workflow_status_id_idx" ON "workflow_instances"("workflow_status_id");

-- CreateIndex
CREATE INDEX "workflow_instances_entity_type_id_entity_id_idx" ON "workflow_instances"("entity_type_id", "entity_id");

-- CreateIndex
CREATE INDEX "workflow_step_dependencies_dependency_type_id_idx" ON "workflow_step_dependencies"("dependency_type_id");

-- CreateIndex
CREATE INDEX "workflow_step_field_mappings_data_direction_id_idx" ON "workflow_step_field_mappings"("data_direction_id");

-- CreateIndex
CREATE INDEX "workflow_step_instances_status_id_idx" ON "workflow_step_instances"("status_id");

-- CreateIndex
CREATE INDEX "workflow_steps_step_type_id_idx" ON "workflow_steps"("step_type_id");

-- AddForeignKey
ALTER TABLE "insurer_product_registry_env" ADD CONSTRAINT "insurer_product_registry_env_environment_id_fkey" FOREIGN KEY ("environment_id") REFERENCES "api_engine_key_value_store"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "insurer_product_registry_env" ADD CONSTRAINT "insurer_product_registry_env_integration_status_id_fkey" FOREIGN KEY ("integration_status_id") REFERENCES "api_engine_key_value_store"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "field_mappings" ADD CONSTRAINT "field_mappings_data_direction_id_fkey" FOREIGN KEY ("data_direction_id") REFERENCES "api_engine_key_value_store"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "form_overlays" ADD CONSTRAINT "form_overlays_overlay_type_id_fkey" FOREIGN KEY ("overlay_type_id") REFERENCES "api_engine_key_value_store"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "schemas" ADD CONSTRAINT "schemas_compatibility_mode_id_fkey" FOREIGN KEY ("compatibility_mode_id") REFERENCES "api_engine_key_value_store"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "schema_overlays" ADD CONSTRAINT "schema_overlays_overlay_type_id_fkey" FOREIGN KEY ("overlay_type_id") REFERENCES "api_engine_key_value_store"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "schema_dependencies" ADD CONSTRAINT "schema_dependencies_dependency_type_id_fkey" FOREIGN KEY ("dependency_type_id") REFERENCES "api_engine_key_value_store"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "schema_bindings" ADD CONSTRAINT "schema_bindings_binding_context_id_fkey" FOREIGN KEY ("binding_context_id") REFERENCES "api_engine_key_value_store"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "schema_bindings" ADD CONSTRAINT "schema_bindings_binding_target_type_id_fkey" FOREIGN KEY ("binding_target_type_id") REFERENCES "api_engine_key_value_store"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "schema_bindings" ADD CONSTRAINT "schema_bindings_environment_id_fkey" FOREIGN KEY ("environment_id") REFERENCES "api_engine_key_value_store"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "schema_validations" ADD CONSTRAINT "schema_validations_validation_type_id_fkey" FOREIGN KEY ("validation_type_id") REFERENCES "api_engine_key_value_store"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "schema_validations" ADD CONSTRAINT "schema_validations_validation_status_id_fkey" FOREIGN KEY ("validation_status_id") REFERENCES "api_engine_key_value_store"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "schema_changelog" ADD CONSTRAINT "schema_changelog_change_type_id_fkey" FOREIGN KEY ("change_type_id") REFERENCES "api_engine_key_value_store"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "api_registry" ADD CONSTRAINT "api_registry_api_status_id_fkey" FOREIGN KEY ("api_status_id") REFERENCES "api_engine_key_value_store"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "api_endpoints" ADD CONSTRAINT "api_endpoints_protocol_id_fkey" FOREIGN KEY ("protocol_id") REFERENCES "api_engine_key_value_store"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "api_endpoints" ADD CONSTRAINT "api_endpoints_auth_type_id_fkey" FOREIGN KEY ("auth_type_id") REFERENCES "api_engine_key_value_store"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "api_endpoints" ADD CONSTRAINT "api_endpoints_environment_id_fkey" FOREIGN KEY ("environment_id") REFERENCES "api_engine_key_value_store"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "api_operations" ADD CONSTRAINT "api_operations_protocol_id_fkey" FOREIGN KEY ("protocol_id") REFERENCES "api_engine_key_value_store"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "api_operations" ADD CONSTRAINT "api_operations_http_method_id_fkey" FOREIGN KEY ("http_method_id") REFERENCES "api_engine_key_value_store"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "api_operations" ADD CONSTRAINT "api_operations_graphql_operation_type_id_fkey" FOREIGN KEY ("graphql_operation_type_id") REFERENCES "api_engine_key_value_store"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "workflow_dictionary" ADD CONSTRAINT "workflow_dictionary_workflow_category_fkey" FOREIGN KEY ("workflow_category") REFERENCES "api_engine_key_value_store"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "workflow_steps" ADD CONSTRAINT "workflow_steps_step_type_id_fkey" FOREIGN KEY ("step_type_id") REFERENCES "api_engine_key_value_store"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "workflow_step_dependencies" ADD CONSTRAINT "workflow_step_dependencies_dependency_type_id_fkey" FOREIGN KEY ("dependency_type_id") REFERENCES "api_engine_key_value_store"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "workflow_bindings" ADD CONSTRAINT "workflow_bindings_binding_type_id_fkey" FOREIGN KEY ("binding_type_id") REFERENCES "api_engine_key_value_store"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "workflow_bindings" ADD CONSTRAINT "workflow_bindings_environment_id_fkey" FOREIGN KEY ("environment_id") REFERENCES "api_engine_key_value_store"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "workflow_step_field_mappings" ADD CONSTRAINT "workflow_step_field_mappings_data_direction_id_fkey" FOREIGN KEY ("data_direction_id") REFERENCES "api_engine_key_value_store"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "workflow_instances" ADD CONSTRAINT "workflow_instances_entity_type_id_fkey" FOREIGN KEY ("entity_type_id") REFERENCES "api_engine_key_value_store"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "workflow_instances" ADD CONSTRAINT "workflow_instances_workflow_status_id_fkey" FOREIGN KEY ("workflow_status_id") REFERENCES "api_engine_key_value_store"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "workflow_step_instances" ADD CONSTRAINT "workflow_step_instances_status_id_fkey" FOREIGN KEY ("status_id") REFERENCES "api_engine_key_value_store"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
