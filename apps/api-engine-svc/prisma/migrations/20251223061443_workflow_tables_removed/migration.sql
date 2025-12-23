/*
  Warnings:

  - You are about to drop the `workflow_bindings` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `workflow_dictionary` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `workflow_instances` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `workflow_step_dependencies` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `workflow_step_field_mappings` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `workflow_step_instances` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `workflow_steps` table. If the table is not empty, all the data it contains will be lost.

*/
-- DropForeignKey
ALTER TABLE "public"."workflow_bindings" DROP CONSTRAINT "workflow_bindings_binding_type_id_fkey";

-- DropForeignKey
ALTER TABLE "public"."workflow_bindings" DROP CONSTRAINT "workflow_bindings_environment_id_fkey";

-- DropForeignKey
ALTER TABLE "public"."workflow_bindings" DROP CONSTRAINT "workflow_bindings_workflow_step_id_fkey";

-- DropForeignKey
ALTER TABLE "public"."workflow_dictionary" DROP CONSTRAINT "workflow_dictionary_i_registry_id_fkey";

-- DropForeignKey
ALTER TABLE "public"."workflow_dictionary" DROP CONSTRAINT "workflow_dictionary_workflow_category_id_fkey";

-- DropForeignKey
ALTER TABLE "public"."workflow_instances" DROP CONSTRAINT "workflow_instances_entity_type_id_fkey";

-- DropForeignKey
ALTER TABLE "public"."workflow_instances" DROP CONSTRAINT "workflow_instances_workflow_dictionary_id_fkey";

-- DropForeignKey
ALTER TABLE "public"."workflow_instances" DROP CONSTRAINT "workflow_instances_workflow_status_id_fkey";

-- DropForeignKey
ALTER TABLE "public"."workflow_step_dependencies" DROP CONSTRAINT "workflow_step_dependencies_dependency_type_id_fkey";

-- DropForeignKey
ALTER TABLE "public"."workflow_step_dependencies" DROP CONSTRAINT "workflow_step_dependencies_depends_on_step_id_fkey";

-- DropForeignKey
ALTER TABLE "public"."workflow_step_dependencies" DROP CONSTRAINT "workflow_step_dependencies_step_id_fkey";

-- DropForeignKey
ALTER TABLE "public"."workflow_step_field_mappings" DROP CONSTRAINT "workflow_step_field_mappings_data_direction_id_fkey";

-- DropForeignKey
ALTER TABLE "public"."workflow_step_field_mappings" DROP CONSTRAINT "workflow_step_field_mappings_field_id_fkey";

-- DropForeignKey
ALTER TABLE "public"."workflow_step_field_mappings" DROP CONSTRAINT "workflow_step_field_mappings_workflow_step_id_fkey";

-- DropForeignKey
ALTER TABLE "public"."workflow_step_instances" DROP CONSTRAINT "workflow_step_instances_step_status_id_fkey";

-- DropForeignKey
ALTER TABLE "public"."workflow_step_instances" DROP CONSTRAINT "workflow_step_instances_workflow_instance_id_fkey";

-- DropForeignKey
ALTER TABLE "public"."workflow_step_instances" DROP CONSTRAINT "workflow_step_instances_workflow_step_id_fkey";

-- DropForeignKey
ALTER TABLE "public"."workflow_steps" DROP CONSTRAINT "workflow_steps_step_type_id_fkey";

-- DropForeignKey
ALTER TABLE "public"."workflow_steps" DROP CONSTRAINT "workflow_steps_workflow_dictionary_id_fkey";

-- DropTable
DROP TABLE "public"."workflow_bindings";

-- DropTable
DROP TABLE "public"."workflow_dictionary";

-- DropTable
DROP TABLE "public"."workflow_instances";

-- DropTable
DROP TABLE "public"."workflow_step_dependencies";

-- DropTable
DROP TABLE "public"."workflow_step_field_mappings";

-- DropTable
DROP TABLE "public"."workflow_step_instances";

-- DropTable
DROP TABLE "public"."workflow_steps";

-- DropEnum
DROP TYPE "public"."BindingType";

-- DropEnum
DROP TYPE "public"."EntityType";

-- DropEnum
DROP TYPE "public"."StepType";

-- DropEnum
DROP TYPE "public"."WorkflowDependencyType";

-- DropEnum
DROP TYPE "public"."WorkflowStatus";

-- DropEnum
DROP TYPE "public"."WorkflowStepStatus";
