-- CreateEnum
CREATE TYPE "public"."PaymentStatus" AS ENUM ('INITIATED', 'PENDING', 'SUCCESS', 'FAILURE', 'CANCELLED');

-- CreateEnum
CREATE TYPE "public"."PaymentGateway" AS ENUM ('EXTERNAL', 'INTERNAL', 'PHONEPE', 'RAZORPAY', 'CASHFREE');

-- CreateEnum
CREATE TYPE "public"."PaymentMode" AS ENUM ('UPI', 'NET_BANKING', 'CREDIT_CARD', 'DEBIT_CARD', 'WALLET', 'EMI', 'NEFT_RTGS', 'CASH', 'CHEQUE');

-- CreateTable
CREATE TABLE "public"."payment_transactions" (
    "id" TEXT NOT NULL,
    "entity_id" TEXT,
    "instance_key" TEXT,
    "transaction_id" TEXT,
    "order_id" TEXT,
    "bank_ref_no" TEXT,
    "workflow_instance_id" TEXT,
    "payment_gateway" "public"."PaymentGateway" NOT NULL DEFAULT 'EXTERNAL',
    "payment_mode" "public"."PaymentMode" NOT NULL DEFAULT 'UPI',
    "amount" DECIMAL(65,30),
    "currency" TEXT NOT NULL DEFAULT 'INR',
    "payment_status" "public"."PaymentStatus" NOT NULL DEFAULT 'INITIATED',
    "payment_date" TIMESTAMP(3),
    "metadata" JSONB,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "is_deleted" BOOLEAN NOT NULL DEFAULT false,
    "created_by" TEXT,
    "updated_by" TEXT,
    "deleted_by" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    "deleted_at" TIMESTAMP(3),

    CONSTRAINT "payment_transactions_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "payment_transactions_entity_id_idx" ON "public"."payment_transactions"("entity_id");

-- CreateIndex
CREATE INDEX "payment_transactions_workflow_instance_id_idx" ON "public"."payment_transactions"("workflow_instance_id");

-- CreateIndex
DROP INDEX IF EXISTS "payment_transactions_transaction_id_idx";
CREATE UNIQUE INDEX payment_transactions_transaction_id_unique ON "payment_transactions"("transaction_id") WHERE is_deleted = false;
