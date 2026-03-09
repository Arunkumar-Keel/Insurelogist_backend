-- CreateEnum
CREATE TYPE "KeyType" AS ENUM ('rsa_public', 'rsa_private', 'aes_symmetric', 'signing_key');

-- CreateEnum
CREATE TYPE "KeyOwner" AS ENUM ('self', 'provider');

-- AlterTable
ALTER TABLE "api_operations" ADD COLUMN     "encryption_layers" JSONB,
ADD COLUMN     "requires_encryption" BOOLEAN NOT NULL DEFAULT false;

-- CreateTable
CREATE TABLE "api_authentication_configs" (
    "id" TEXT NOT NULL,
    "api_registry_id" TEXT NOT NULL,
    "environment_id" TEXT NOT NULL,
    "auth_scheme_id" TEXT NOT NULL,
    "static_credentials" JSONB,
    "encryption_config" JSONB,
    "key_rotation_config" JSONB,
    "custom_headers" JSONB,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "is_deleted" BOOLEAN NOT NULL DEFAULT false,
    "created_by" TEXT,
    "updated_by" TEXT,
    "deleted_by" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    "deleted_at" TIMESTAMP(3),

    CONSTRAINT "api_authentication_configs_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "crypto_key_store" (
    "id" TEXT NOT NULL,
    "auth_config_id" TEXT NOT NULL,
    "key_owner" "KeyOwner" NOT NULL,
    "key_type" "KeyType" NOT NULL,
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

-- CreateTable
CREATE TABLE "api_request_logs" (
    "id" TEXT NOT NULL,
    "api_operation_id" TEXT NOT NULL,
    "auth_config_id" TEXT NOT NULL,
    "request_uid" TEXT NOT NULL,
    "api_key_hash" TEXT NOT NULL,
    "api_key_generated_at" TIMESTAMP(3) NOT NULL,
    "api_key_expires_at" TIMESTAMP(3) NOT NULL,
    "hit_count" INTEGER NOT NULL DEFAULT 1,
    "encryption_key_id" TEXT,
    "response_status" INTEGER,
    "response_time_ms" INTEGER,
    "error_message" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "api_request_logs_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "idx_auth_config_api_registry_env" ON "api_authentication_configs"("api_registry_id", "environment_id");

-- CreateIndex
CREATE INDEX "api_authentication_configs_is_active_is_deleted_idx" ON "api_authentication_configs"("is_active", "is_deleted");

-- CreateIndex
CREATE UNIQUE INDEX "api_authentication_configs_api_registry_id_environment_id_i_key" ON "api_authentication_configs"("api_registry_id", "environment_id", "is_deleted");

-- CreateIndex
CREATE INDEX "idx_key_store_auth_config" ON "crypto_key_store"("auth_config_id");

-- CreateIndex
CREATE INDEX "idx_key_store_owner_role" ON "crypto_key_store"("key_owner", "key_role", "valid_from");

-- CreateIndex
CREATE INDEX "idx_key_store_validity" ON "crypto_key_store"("valid_from", "valid_until");

-- CreateIndex
CREATE INDEX "crypto_key_store_is_active_is_deleted_idx" ON "crypto_key_store"("is_active", "is_deleted");

-- CreateIndex
CREATE INDEX "api_request_logs_api_key_hash_api_key_generated_at_idx" ON "api_request_logs"("api_key_hash", "api_key_generated_at");

-- CreateIndex
CREATE INDEX "api_request_logs_auth_config_id_created_at_idx" ON "api_request_logs"("auth_config_id", "created_at" DESC);

-- CreateIndex
CREATE INDEX "api_request_logs_api_operation_id_created_at_idx" ON "api_request_logs"("api_operation_id", "created_at" DESC);

-- CreateIndex
CREATE INDEX "api_request_logs_request_uid_idx" ON "api_request_logs"("request_uid");

-- CreateIndex
CREATE INDEX "api_operations_requires_encryption_idx" ON "api_operations"("requires_encryption");

-- AddForeignKey
ALTER TABLE "api_authentication_configs" ADD CONSTRAINT "api_authentication_configs_api_registry_id_fkey" FOREIGN KEY ("api_registry_id") REFERENCES "api_registry"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "api_authentication_configs" ADD CONSTRAINT "api_authentication_configs_environment_id_fkey" FOREIGN KEY ("environment_id") REFERENCES "api_engine_key_value_store"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "api_authentication_configs" ADD CONSTRAINT "api_authentication_configs_auth_scheme_id_fkey" FOREIGN KEY ("auth_scheme_id") REFERENCES "api_engine_key_value_store"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "crypto_key_store" ADD CONSTRAINT "crypto_key_store_auth_config_id_fkey" FOREIGN KEY ("auth_config_id") REFERENCES "api_authentication_configs"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "api_request_logs" ADD CONSTRAINT "api_request_logs_api_operation_id_fkey" FOREIGN KEY ("api_operation_id") REFERENCES "api_operations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "api_request_logs" ADD CONSTRAINT "api_request_logs_auth_config_id_fkey" FOREIGN KEY ("auth_config_id") REFERENCES "api_authentication_configs"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "api_request_logs" ADD CONSTRAINT "api_request_logs_encryption_key_id_fkey" FOREIGN KEY ("encryption_key_id") REFERENCES "crypto_key_store"("id") ON DELETE SET NULL ON UPDATE CASCADE;
