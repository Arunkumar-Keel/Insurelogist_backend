-- CreateEnum
CREATE TYPE "AuditStatus" AS ENUM ('PENDING', 'PROCESSED', 'ARCHIVE');

-- CreateEnum
CREATE TYPE "AuditSeverity" AS ENUM ('INFO', 'WARN', 'ERROR');

-- CreateEnum
CREATE TYPE "AuditEventCategory" AS ENUM ('DOMAIN', 'SECURITY');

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
    "event_category" "AuditEventCategory",
    "entity_type_id" TEXT,
    "entity_id" TEXT,
    "action_desc" TEXT,
    "source_service" TEXT NOT NULL,
    "severity" "AuditSeverity" NOT NULL DEFAULT 'INFO',
    "tenant_id" TEXT,
    "performed_by" TEXT,
    "performed_by_name" TEXT,
    "performed_role" TEXT,
    "request_id" TEXT,
    "correlation_id" TEXT,
    "ip_address" TEXT,
    "user_agent" TEXT,
    "delta_data" JSONB,
    "signature_hash" TEXT,
    "full_before_data" JSONB,
    "full_after_data" JSONB,
    "metadata" JSONB,
    "status" "AuditStatus" NOT NULL DEFAULT 'PENDING',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "processed_at" TIMESTAMP(3),
    "archived_at" TIMESTAMP(3),

    CONSTRAINT "audit_log_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "thirdparty_audit" (
    "id" BIGSERIAL NOT NULL,
    "partner" TEXT NOT NULL,
    "partner_endpoint" TEXT,
    "request_id" TEXT,
    "correlation_id" TEXT,
    "source_service" TEXT NOT NULL,
    "method" TEXT,
    "status_code" INTEGER,
    "status" TEXT,
    "duration_ms" INTEGER,
    "request_headers" JSONB,
    "request_payload" TEXT,
    "response_headers" JSONB,
    "response_payload" TEXT,
    "error_message" TEXT,
    "retry_count" INTEGER,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "thirdparty_audit_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "audit_event_type_is_active_idx" ON "audit_event_type"("is_active");

-- CreateIndex
CREATE INDEX "audit_event_type_is_deleted_idx" ON "audit_event_type"("is_deleted");

-- CreateIndex
CREATE INDEX "audit_log_entity_type_id_entity_id_created_at_idx" ON "audit_log"("entity_type_id", "entity_id", "created_at");

-- CreateIndex
CREATE INDEX "audit_log_performed_by_created_at_idx" ON "audit_log"("performed_by", "created_at");

-- CreateIndex
CREATE INDEX "audit_log_source_service_idx" ON "audit_log"("source_service");

-- CreateIndex
CREATE INDEX "audit_log_severity_idx" ON "audit_log"("severity");

-- CreateIndex
CREATE INDEX "thirdparty_audit_partner_created_at_idx" ON "thirdparty_audit"("partner", "created_at");

-- CreateIndex
CREATE INDEX "thirdparty_audit_request_id_idx" ON "thirdparty_audit"("request_id");

-- CreateIndex
CREATE INDEX "thirdparty_audit_correlation_id_idx" ON "thirdparty_audit"("correlation_id");

-- AddForeignKey
ALTER TABLE "audit_log" ADD CONSTRAINT "audit_log_event_type_id_fkey" FOREIGN KEY ("event_type_id") REFERENCES "audit_event_type"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
