-- CreateTable
CREATE TABLE "insurer_medical_question" (
    "id" TEXT NOT NULL,
    "g_insurer_id" TEXT NOT NULL,
    "g_question_id" TEXT NOT NULL,
    "insurer_question_code" TEXT NOT NULL,
    "insurer_question_text" TEXT,
    "is_mandatory" BOOLEAN NOT NULL DEFAULT false,
    "config" JSONB,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "is_deleted" BOOLEAN NOT NULL DEFAULT false,
    "created_by" TEXT,
    "updated_by" TEXT,
    "deleted_by" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    "deleted_at" TIMESTAMP(3),

    CONSTRAINT "insurer_medical_question_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "insurer_medical_question_map" (
    "id" TEXT NOT NULL,
    "g_product_id" TEXT NOT NULL,
    "g_sub_product_id" TEXT,
    "i_plan_variant_id" TEXT,
    "i_question_id" TEXT NOT NULL,
    "sort_order" INTEGER NOT NULL DEFAULT 0,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "is_deleted" BOOLEAN NOT NULL DEFAULT false,
    "created_by" TEXT,
    "updated_by" TEXT,
    "deleted_by" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    "deleted_at" TIMESTAMP(3),

    CONSTRAINT "insurer_medical_question_map_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "insurer_medical_question_g_insurer_id_idx" ON "insurer_medical_question"("g_insurer_id");

-- CreateIndex
CREATE INDEX "insurer_medical_question_g_question_id_idx" ON "insurer_medical_question"("g_question_id");

-- CreateIndex
CREATE INDEX "insurer_medical_question_insurer_question_code_idx" ON "insurer_medical_question"("insurer_question_code");

-- CreateIndex
CREATE INDEX "insurer_medical_question_is_active_idx" ON "insurer_medical_question"("is_active");

-- CreateIndex
CREATE INDEX "insurer_medical_question_is_deleted_idx" ON "insurer_medical_question"("is_deleted");

-- CreateIndex
CREATE INDEX "insurer_medical_question_map_g_product_id_idx" ON "insurer_medical_question_map"("g_product_id");

-- CreateIndex
CREATE INDEX "insurer_medical_question_map_g_sub_product_id_idx" ON "insurer_medical_question_map"("g_sub_product_id");

-- CreateIndex
CREATE INDEX "insurer_medical_question_map_i_question_id_idx" ON "insurer_medical_question_map"("i_question_id");

-- CreateIndex
CREATE INDEX "insurer_medical_question_map_is_active_idx" ON "insurer_medical_question_map"("is_active");

-- CreateIndex
CREATE INDEX "insurer_medical_question_map_is_deleted_idx" ON "insurer_medical_question_map"("is_deleted");

-- AddForeignKey
ALTER TABLE "insurer_medical_question_map" ADD CONSTRAINT "insurer_medical_question_map_i_question_id_fkey" FOREIGN KEY ("i_question_id") REFERENCES "insurer_medical_question"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "insurer_medical_question_map" ADD CONSTRAINT "insurer_medical_question_map_i_plan_variant_id_fkey" FOREIGN KEY ("i_plan_variant_id") REFERENCES "insurer_sub_product_variant"("id") ON DELETE SET NULL ON UPDATE CASCADE;
