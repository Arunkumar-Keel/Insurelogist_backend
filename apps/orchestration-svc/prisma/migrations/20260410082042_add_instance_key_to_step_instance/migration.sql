-- AlterTable
ALTER TABLE "public"."workflow_step_instances" ADD COLUMN     "instance_key" TEXT;

-- CreateIndex
CREATE INDEX "workflow_step_instances_instance_key_idx" ON "public"."workflow_step_instances"("instance_key");
