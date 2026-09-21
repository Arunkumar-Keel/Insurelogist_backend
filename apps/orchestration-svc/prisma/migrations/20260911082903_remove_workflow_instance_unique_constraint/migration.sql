-- Drop the unique constraint/index on entity_type_id, entity_id, i_registry_id
DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'workflow_instances_entity_type_id_entity_id_i_registry_id_key') THEN
        ALTER TABLE "workflow_instances" DROP CONSTRAINT "workflow_instances_entity_type_id_entity_id_i_registry_id_key";
    END IF;
    IF EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'workflow_instances_entity_type_id_entity_id_i_registry_id_is_deleted_key') THEN
        ALTER TABLE "workflow_instances" DROP CONSTRAINT "workflow_instances_entity_type_id_entity_id_i_registry_id_is_deleted_key";
    END IF;
END $$;

DROP INDEX IF EXISTS "workflow_instances_entity_type_id_entity_id_i_registry_id_key";
DROP INDEX IF EXISTS "workflow_instances_entity_type_id_entity_id_i_registry_id_is_deleted_key";