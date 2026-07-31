-- CreateTable
CREATE TABLE "insurer_feature" (
    "id" TEXT NOT NULL,
    "i_category_id" TEXT,
    "g_product_id" TEXT,
    "g_insurer_id" TEXT NOT NULL,
    "g_sub_product_id" TEXT NOT NULL,
    "feature_text" TEXT NOT NULL,
    "feature_short_text" TEXT,
    "feature_crisp_value" TEXT,
    "feature_score" INTEGER NOT NULL DEFAULT 0,
    "feature_order" INTEGER NOT NULL DEFAULT 0,
    "is_highlight" BOOLEAN NOT NULL DEFAULT false,
    "is_crm_feature" BOOLEAN NOT NULL DEFAULT true,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "is_deleted" BOOLEAN NOT NULL DEFAULT false,
    "created_by" TEXT,
    "updated_by" TEXT,
    "deleted_by" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    "deleted_at" TIMESTAMP(3),

    CONSTRAINT "insurer_feature_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "insurer_feature_g_insurer_id_g_sub_product_id_idx" ON "insurer_feature"("g_insurer_id", "g_sub_product_id");

-- CreateIndex
CREATE INDEX "insurer_feature_g_product_id_idx" ON "insurer_feature"("g_product_id");

-- CreateIndex
CREATE INDEX "insurer_feature_i_category_id_idx" ON "insurer_feature"("i_category_id");

-- CreateIndex
CREATE INDEX "insurer_feature_is_active_is_deleted_idx" ON "insurer_feature"("is_active", "is_deleted");

-- AddForeignKey
ALTER TABLE "insurer_feature" ADD CONSTRAINT "insurer_feature_i_category_id_fkey" FOREIGN KEY ("i_category_id") REFERENCES "insurer_key_value_store"("id") ON DELETE SET NULL ON UPDATE CASCADE;
