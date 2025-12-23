-- DropForeignKey
ALTER TABLE "public"."workflow_bindings" DROP CONSTRAINT "workflow_bindings_environment_id_fkey";

-- DropForeignKey
ALTER TABLE "public"."workflow_step_field_mappings" DROP CONSTRAINT "workflow_step_field_mappings_data_direction_id_fkey";
