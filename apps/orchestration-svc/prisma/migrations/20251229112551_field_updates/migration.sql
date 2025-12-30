/*
  Warnings:

  - You are about to drop the column `workflow_status_id` on the `workflow_instances` table. All the data in the column will be lost.
  - You are about to drop the column `step_status_id` on the `workflow_step_instances` table. All the data in the column will be lost.
  - Added the required column `workflow_status` to the `workflow_instances` table without a default value. This is not possible if the table is not empty.
  - Added the required column `step_status` to the `workflow_step_instances` table without a default value. This is not possible if the table is not empty.

*/
-- DropForeignKey
ALTER TABLE "public"."workflow_instances" DROP CONSTRAINT "workflow_instances_workflow_status_id_fkey";

-- DropForeignKey
ALTER TABLE "public"."workflow_step_instances" DROP CONSTRAINT "workflow_step_instances_step_status_id_fkey";

-- DropIndex
DROP INDEX "public"."workflow_instances_workflow_status_id_idx";

-- DropIndex
DROP INDEX "public"."workflow_step_instances_step_status_id_idx";

-- AlterTable
ALTER TABLE "public"."workflow_instances" DROP COLUMN "workflow_status_id",
ADD COLUMN     "workflow_status" "public"."WorkflowStatus" NOT NULL;

-- AlterTable
ALTER TABLE "public"."workflow_step_instances" DROP COLUMN "step_status_id",
ADD COLUMN     "step_status" "public"."WorkflowStepStatus" NOT NULL;

-- DropEnum
DROP TYPE "public"."BindingType";

-- DropEnum
DROP TYPE "public"."StepType";

-- DropEnum
DROP TYPE "public"."WorkflowDependencyType";

-- CreateIndex
CREATE INDEX "workflow_instances_workflow_status_idx" ON "public"."workflow_instances"("workflow_status");

-- CreateIndex
CREATE INDEX "workflow_step_instances_step_status_idx" ON "public"."workflow_step_instances"("step_status");
