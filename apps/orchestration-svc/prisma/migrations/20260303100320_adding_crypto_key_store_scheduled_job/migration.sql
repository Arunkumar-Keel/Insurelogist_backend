-- CreateEnum
CREATE TYPE "public"."ScheduledJobStatus" AS ENUM ('success', 'failed', 'skipped', 'running');

-- CreateEnum
CREATE TYPE "public"."KeyType" AS ENUM ('rsa_public', 'rsa_private', 'aes_symmetric', 'signing_key');

-- CreateEnum
CREATE TYPE "public"."KeyOwner" AS ENUM ('self', 'provider');

-- CreateTable
CREATE TABLE "public"."scheduled_jobs" (
    "id" TEXT NOT NULL,
    "job_name" TEXT NOT NULL,
    "job_type" TEXT NOT NULL,
    "schedule_expression" TEXT NOT NULL,
    "target_api_registry_id" TEXT,
    "target_auth_config_id" TEXT,
    "job_config" JSONB,
    "last_run_at" TIMESTAMP(3),
    "next_run_at" TIMESTAMP(3),
    "last_run_status" "public"."ScheduledJobStatus",
    "last_run_duration_ms" INTEGER,
    "last_error_message" TEXT,
    "retry_count" INTEGER NOT NULL DEFAULT 0,
    "max_retries" INTEGER NOT NULL DEFAULT 3,
    "retry_backoff_ms" INTEGER DEFAULT 60000,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "is_deleted" BOOLEAN NOT NULL DEFAULT false,
    "created_by" TEXT,
    "updated_by" TEXT,
    "deleted_by" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    "deleted_at" TIMESTAMP(3),

    CONSTRAINT "scheduled_jobs_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."crypto_key_store" (
    "id" TEXT NOT NULL,
    "auth_config_id" TEXT NOT NULL,
    "key_owner" "public"."KeyOwner" NOT NULL,
    "key_type" "public"."KeyType" NOT NULL,
    "key_role" TEXT NOT NULL,
    "key_material" TEXT NOT NULL,
    "valid_from" TIMESTAMP(3) NOT NULL,
    "valid_until" TIMESTAMP(3),
    "metadata" JSONB,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "is_deleted" BOOLEAN NOT NULL DEFAULT false,
    "created_by" TEXT,
    "updated_by" TEXT,
    "deleted_by" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    "deleted_at" TIMESTAMP(3),

    CONSTRAINT "crypto_key_store_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "idx_scheduled_job_type_next_run" ON "public"."scheduled_jobs"("job_type", "next_run_at");

-- CreateIndex
CREATE INDEX "idx_scheduled_job_next_run" ON "public"."scheduled_jobs"("next_run_at");

-- CreateIndex
CREATE INDEX "scheduled_jobs_is_active_is_deleted_idx" ON "public"."scheduled_jobs"("is_active", "is_deleted");

-- CreateIndex
CREATE INDEX "idx_scheduled_job_target_registry" ON "public"."scheduled_jobs"("target_api_registry_id");

-- CreateIndex
CREATE INDEX "idx_key_store_auth_config" ON "public"."crypto_key_store"("auth_config_id");

-- CreateIndex
CREATE INDEX "idx_key_store_owner_role" ON "public"."crypto_key_store"("key_owner", "key_role", "valid_from");

-- CreateIndex
CREATE INDEX "idx_key_store_validity" ON "public"."crypto_key_store"("valid_from", "valid_until");

-- CreateIndex
CREATE INDEX "crypto_key_store_is_active_is_deleted_idx" ON "public"."crypto_key_store"("is_active", "is_deleted");
