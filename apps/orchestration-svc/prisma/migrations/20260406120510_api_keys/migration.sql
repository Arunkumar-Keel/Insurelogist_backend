-- CreateTable
CREATE TABLE "public"."api_session_keys" (
    "id" TEXT NOT NULL,
    "auth_config_id" TEXT NOT NULL,
    "time_block" TEXT,
    "plain_api_key" TEXT NOT NULL,
    "api_key_hash" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "expires_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "api_session_keys_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "api_session_keys_api_key_hash_key" ON "public"."api_session_keys"("api_key_hash");

-- CreateIndex
CREATE INDEX "api_session_keys_auth_config_id_time_block_idx" ON "public"."api_session_keys"("auth_config_id", "time_block");

-- CreateIndex
CREATE INDEX "api_session_keys_created_at_idx" ON "public"."api_session_keys"("created_at");
