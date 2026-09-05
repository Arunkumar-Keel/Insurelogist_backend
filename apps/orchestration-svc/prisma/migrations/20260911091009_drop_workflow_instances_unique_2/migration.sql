-- Drop the specific unique constraint/index 'workflow_instances_unique_2' discovered in the database
DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'workflow_instances_unique_2') THEN
        ALTER TABLE "workflow_instances" DROP CONSTRAINT "workflow_instances_unique_2";
    END IF;
END $$;

DROP INDEX IF EXISTS "workflow_instances_unique_2";