-- CreateTable
CREATE TABLE "public"."proposal_transactions" (
    "id" TEXT NOT NULL,
    "entity_id" TEXT,
    "instance_key" TEXT,
    "transaction_id" TEXT,
    "order_id" TEXT,
    "proposal_number" TEXT,
    "policy_number" TEXT,
    "proposal_status" TEXT,
    "insurer_code" TEXT,
    "g_product_id" TEXT,
    "g_sub_product" TEXT,
    "variant_id" TEXT,
    "uw_decision" TEXT,
    "uw_remarks" TEXT,
    "premium_amount" DECIMAL(65,30),
    "loading_amount" DECIMAL(65,30),
    "metadata" JSONB,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "is_deleted" BOOLEAN NOT NULL DEFAULT false,
    "created_by" TEXT,
    "updated_by" TEXT,
    "deleted_by" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    "deleted_at" TIMESTAMP(3),

    CONSTRAINT "proposal_transactions_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "proposal_transactions_entity_id_idx" ON "public"."proposal_transactions"("entity_id");

-- CreateIndex
CREATE INDEX "proposal_transactions_instance_key_idx" ON "public"."proposal_transactions"("instance_key");

-- CreateIndex
CREATE INDEX "proposal_transactions_transaction_id_idx" ON "public"."proposal_transactions"("transaction_id");

-- CreateIndex
CREATE INDEX "proposal_transactions_proposal_number_idx" ON "public"."proposal_transactions"("proposal_number");

-- CreateIndex
CREATE INDEX "proposal_transactions_policy_number_idx" ON "public"."proposal_transactions"("policy_number");

-- CreateIndex
CREATE INDEX "proposal_transactions_order_id_idx" ON "public"."proposal_transactions"("order_id");

-- CreateIndex
CREATE INDEX "proposal_transactions_variant_id_idx" ON "public"."proposal_transactions"("variant_id");
