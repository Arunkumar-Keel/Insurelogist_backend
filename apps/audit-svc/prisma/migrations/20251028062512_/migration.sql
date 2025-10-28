/*
  Warnings:

  - You are about to drop the column `entity_name` on the `audit_log` table. All the data in the column will be lost.

*/
-- DropIndex
DROP INDEX "public"."audit_log_entity_name_entity_id_created_at_idx";

-- AlterTable
ALTER TABLE "audit_log" DROP COLUMN "entity_name";

-- CreateIndex
CREATE INDEX "audit_log_entity_type_id_entity_id_created_at_idx" ON "audit_log"("entity_type_id", "entity_id", "created_at");
