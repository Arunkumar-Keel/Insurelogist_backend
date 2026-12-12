-- CreateTable
CREATE TABLE "public"."proposal_medical_answers" (
    "id" TEXT NOT NULL,
    "proposal_transaction_id" TEXT NOT NULL,
    "member_key" TEXT NOT NULL,
    "g_question_id" TEXT NOT NULL,
    "i_question_id" TEXT,
    "parent_answer_id" TEXT,
    "repeat_index" INTEGER NOT NULL DEFAULT 0,
    "answer_scope_key" TEXT NOT NULL DEFAULT 'PROPOSAL',
    "value_boolean" BOOLEAN,
    "value_text" TEXT,
    "value_number" DECIMAL(14,4),
    "value_date" TIMESTAMP(3),
    "value_json" JSONB,
    "selected_option_codes" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "question_code" TEXT NOT NULL,
    "question_title" TEXT,
    "insurer_question_code" TEXT,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "is_deleted" BOOLEAN NOT NULL DEFAULT false,
    "created_by" TEXT,
    "updated_by" TEXT,
    "deleted_by" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    "deleted_at" TIMESTAMP(3),

    CONSTRAINT "proposal_medical_answers_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "proposal_medical_answers_proposal_transaction_id_member_key_idx" ON "public"."proposal_medical_answers"("proposal_transaction_id", "member_key");

-- CreateIndex
CREATE INDEX "proposal_medical_answers_g_question_id_idx" ON "public"."proposal_medical_answers"("g_question_id");

-- CreateIndex
CREATE INDEX "proposal_medical_answers_i_question_id_idx" ON "public"."proposal_medical_answers"("i_question_id");

-- CreateIndex
CREATE INDEX "proposal_medical_answers_parent_answer_id_idx" ON "public"."proposal_medical_answers"("parent_answer_id");

-- CreateIndex
CREATE INDEX "proposal_medical_answers_proposal_transaction_id_g_question_idx" ON "public"."proposal_medical_answers"("proposal_transaction_id", "g_question_id", "member_key", "repeat_index");

-- CreateIndex
CREATE INDEX "proposal_medical_answers_is_active_is_deleted_idx" ON "public"."proposal_medical_answers"("is_active", "is_deleted");

-- AddForeignKey
ALTER TABLE "public"."proposal_medical_answers" ADD CONSTRAINT "proposal_medical_answers_proposal_transaction_id_fkey" FOREIGN KEY ("proposal_transaction_id") REFERENCES "public"."proposal_transactions"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."proposal_medical_answers" ADD CONSTRAINT "proposal_medical_answers_parent_answer_id_fkey" FOREIGN KEY ("parent_answer_id") REFERENCES "public"."proposal_medical_answers"("id") ON DELETE SET NULL ON UPDATE CASCADE;
