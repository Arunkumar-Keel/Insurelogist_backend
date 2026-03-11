/*
  Warnings:

  - You are about to drop the `api_request_logs` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `crypto_key_store` table. If the table is not empty, all the data it contains will be lost.

*/
-- DropForeignKey
ALTER TABLE "public"."api_request_logs" DROP CONSTRAINT "api_request_logs_api_operation_id_fkey";

-- DropForeignKey
ALTER TABLE "public"."api_request_logs" DROP CONSTRAINT "api_request_logs_auth_config_id_fkey";

-- DropForeignKey
ALTER TABLE "public"."api_request_logs" DROP CONSTRAINT "api_request_logs_encryption_key_id_fkey";

-- DropForeignKey
ALTER TABLE "public"."crypto_key_store" DROP CONSTRAINT "crypto_key_store_auth_config_id_fkey";

-- DropTable
DROP TABLE "public"."api_request_logs";

-- DropTable
DROP TABLE "public"."crypto_key_store";

-- DropEnum
DROP TYPE "public"."KeyOwner";

-- DropEnum
DROP TYPE "public"."KeyType";
