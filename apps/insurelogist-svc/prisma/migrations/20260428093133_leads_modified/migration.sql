-- AlterTable
ALTER TABLE "public"."leads" ADD COLUMN     "assigned_at" TIMESTAMP(3),
ADD COLUMN     "assigned_to_ops_id" TEXT,
ADD COLUMN     "callback_reason_id" TEXT,
ADD COLUMN     "callback_reason_text" TEXT,
ADD COLUMN     "cluster_lead_id" TEXT,
ADD COLUMN     "insurance_company" TEXT,
ADD COLUMN     "is_converted" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "last_actioned_at" TIMESTAMP(3),
ADD COLUMN     "next_follow_up" TIMESTAMP(3),
ADD COLUMN     "not_interested_reason_id" TEXT,
ADD COLUMN     "not_interested_text" TEXT,
ADD COLUMN     "payment_date_time" TIMESTAMP(3),
ADD COLUMN     "payment_mode" TEXT,
ADD COLUMN     "payment_proof_url" TEXT,
ADD COLUMN     "policy_document_url" TEXT,
ADD COLUMN     "policy_number" TEXT,
ADD COLUMN     "premium_amount" DECIMAL(65,30),
ADD COLUMN     "quote_document_url" TEXT,
ADD COLUMN     "transaction_ref_no" TEXT;

-- CreateTable
CREATE TABLE "public"."lead_history" (
    "id" TEXT NOT NULL,
    "lead_id" TEXT NOT NULL,
    "previous_status_id" TEXT,
    "new_status_id" TEXT NOT NULL,
    "remarks" TEXT,
    "updated_by" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "lead_history_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "lead_history_lead_id_idx" ON "public"."lead_history"("lead_id");

-- CreateIndex
CREATE INDEX "leads_assigned_to_ops_id_idx" ON "public"."leads"("assigned_to_ops_id");

-- CreateIndex
CREATE INDEX "leads_cluster_lead_id_idx" ON "public"."leads"("cluster_lead_id");

-- AddForeignKey
ALTER TABLE "public"."leads" ADD CONSTRAINT "leads_callback_reason_id_fkey" FOREIGN KEY ("callback_reason_id") REFERENCES "public"."key_value_store"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."leads" ADD CONSTRAINT "leads_not_interested_reason_id_fkey" FOREIGN KEY ("not_interested_reason_id") REFERENCES "public"."key_value_store"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."lead_history" ADD CONSTRAINT "lead_history_lead_id_fkey" FOREIGN KEY ("lead_id") REFERENCES "public"."leads"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
