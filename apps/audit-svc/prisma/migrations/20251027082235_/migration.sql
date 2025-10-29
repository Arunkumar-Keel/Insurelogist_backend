-- CreateEnum
CREATE TYPE "AuditStatus" AS ENUM ('PENDING', 'PROCESSED', 'ARCHIVE');

-- CreateEnum
CREATE TYPE "AuditSeverity" AS ENUM ('INFO', 'WARN', 'ERROR');

-- CreateTable
CREATE TABLE "audit_event_type" (
    "id" BIGSERIAL NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "is_deleted" BOOLEAN NOT NULL DEFAULT false,
    "created_by" TEXT,
    "updated_by" TEXT,
    "deleted_by" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    "deleted_at" TIMESTAMP(3),

    CONSTRAINT "audit_event_type_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "audit_log" (
    "id" BIGSERIAL NOT NULL,
    "event_type_id" BIGINT NOT NULL,
    "entity_name" TEXT NOT NULL,
    "entity_type_id" TEXT,
    "entity_id" TEXT,
    "action_desc" TEXT,
    "source_service" TEXT NOT NULL,
    "severity" "AuditSeverity" NOT NULL DEFAULT 'INFO',
    "performed_by" TEXT,
    "performed_by_name" TEXT,
    "performed_role" TEXT,
    "performed_org_id" TEXT,
    "request_id" TEXT,
    "correlation_id" TEXT,
    "ip_address" TEXT,
    "user_agent" TEXT,
    "delta_data" JSONB,
    "full_before_data" JSONB,
    "full_after_data" JSONB,
    "metadata" JSONB,
    "status" "AuditStatus" NOT NULL DEFAULT 'PENDING',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "processed_at" TIMESTAMP(3),
    "archived_at" TIMESTAMP(3),

    CONSTRAINT "audit_log_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "audit_event_type_is_active_idx" ON "audit_event_type"("is_active");

-- CreateIndex
CREATE INDEX "audit_event_type_is_deleted_idx" ON "audit_event_type"("is_deleted");

-- CreateIndex
CREATE UNIQUE INDEX "audit_event_type_name_is_deleted_key" ON "audit_event_type"("name", "is_deleted");

-- CreateIndex
CREATE INDEX "audit_log_entity_name_entity_id_created_at_idx" ON "audit_log"("entity_name", "entity_id", "created_at");

-- CreateIndex
CREATE INDEX "audit_log_performed_by_created_at_idx" ON "audit_log"("performed_by", "created_at");

-- CreateIndex
CREATE INDEX "audit_log_source_service_idx" ON "audit_log"("source_service");

-- CreateIndex
CREATE INDEX "audit_log_severity_idx" ON "audit_log"("severity");

-- AddForeignKey
ALTER TABLE "audit_log" ADD CONSTRAINT "audit_log_event_type_id_fkey" FOREIGN KEY ("event_type_id") REFERENCES "audit_event_type"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
