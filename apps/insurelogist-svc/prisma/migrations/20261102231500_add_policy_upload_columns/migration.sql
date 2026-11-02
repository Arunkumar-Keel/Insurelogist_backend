-- AlterTable
ALTER TABLE "public"."proposal_transactions" ADD COLUMN     "policy_upload_status" TEXT,
ADD COLUMN     "policy_upload_response" JSONB,
ADD COLUMN     "policy_upload_error" TEXT,
ADD COLUMN     "policy_upload_retry_count" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "policy_upload_attempted_at" TIMESTAMP(3);

-- CreateIndex
CREATE INDEX "proposal_transactions_policy_upload_status_idx" ON "public"."proposal_transactions"("policy_upload_status");
