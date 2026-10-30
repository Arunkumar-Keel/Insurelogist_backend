-- CreateTable
CREATE TABLE "general_medical_question" (
    "id" TEXT NOT NULL,
    "parent_id" TEXT,
    "title" TEXT NOT NULL,
    "description" TEXT,
    "question_type" TEXT NOT NULL,
    "data_type" TEXT NOT NULL,
    "config" JSONB,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "is_deleted" BOOLEAN NOT NULL DEFAULT false,
    "created_by" TEXT,
    "updated_by" TEXT,
    "deleted_by" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    "deleted_at" TIMESTAMP(3),

    CONSTRAINT "general_medical_question_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "general_medical_question_parent_id_idx" ON "general_medical_question"("parent_id");

-- CreateIndex
CREATE INDEX "general_medical_question_is_active_idx" ON "general_medical_question"("is_active");

-- CreateIndex
CREATE INDEX "general_medical_question_is_deleted_idx" ON "general_medical_question"("is_deleted");

-- AddForeignKey
ALTER TABLE "general_medical_question" ADD CONSTRAINT "general_medical_question_parent_id_fkey" FOREIGN KEY ("parent_id") REFERENCES "general_medical_question"("id") ON DELETE SET NULL ON UPDATE CASCADE;
