/*
  Warnings:

  - You are about to drop the column `schema_type` on the `schemas` table. All the data in the column will be lost.
  - You are about to drop the column `status_id` on the `workflow_step_instances` table. All the data in the column will be lost.
  - Added the required column `schema_type_id` to the `schemas` table without a default value. This is not possible if the table is not empty.
  - Added the required column `step_status_id` to the `workflow_step_instances` table without a default value. This is not possible if the table is not empty.

*/
-- DropForeignKey
ALTER TABLE "public"."schemas" DROP CONSTRAINT "schemas_schema_type_fkey";

-- DropForeignKey
ALTER TABLE "public"."workflow_step_instances" DROP CONSTRAINT "workflow_step_instances_status_id_fkey";

-- DropIndex
DROP INDEX "public"."schemas_schema_type_idx";

-- DropIndex
DROP INDEX "public"."workflow_step_instances_status_id_idx";

-- AlterTable
ALTER TABLE "schemas" DROP COLUMN "schema_type",
ADD COLUMN     "schema_type_id" TEXT NOT NULL;

-- AlterTable
ALTER TABLE "workflow_step_instances" DROP COLUMN "status_id",
ADD COLUMN     "step_status_id" TEXT NOT NULL;

-- CreateIndex
CREATE INDEX "schemas_schema_type_id_idx" ON "schemas"("schema_type_id");

-- CreateIndex
CREATE INDEX "workflow_step_instances_step_status_id_idx" ON "workflow_step_instances"("step_status_id");

-- AddForeignKey
ALTER TABLE "schemas" ADD CONSTRAINT "schemas_schema_type_id_fkey" FOREIGN KEY ("schema_type_id") REFERENCES "api_engine_key_value_store"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "workflow_step_instances" ADD CONSTRAINT "workflow_step_instances_step_status_id_fkey" FOREIGN KEY ("step_status_id") REFERENCES "api_engine_key_value_store"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
