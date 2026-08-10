-- CreateTable
CREATE TABLE "insurer_sub_product_variant" (
    "id" TEXT NOT NULL,
    "g_insurer_id" TEXT NOT NULL,
    "g_sub_product_id" TEXT NOT NULL,
    "variant_code" TEXT NOT NULL,
    "variant_name" TEXT NOT NULL,
    "sort_order" INTEGER NOT NULL DEFAULT 0,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "is_deleted" BOOLEAN NOT NULL DEFAULT false,
    "created_by" TEXT,
    "updated_by" TEXT,
    "deleted_by" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    "deleted_at" TIMESTAMP(3),

    CONSTRAINT "insurer_sub_product_variant_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "insurer_feature" (
    "id" TEXT NOT NULL,
    "g_feature_id" TEXT NOT NULL,
    "g_insurer_id" TEXT NOT NULL,
    "g_sub_product_id" TEXT NOT NULL,
    "i_plan_variant_id" TEXT,
    "is_applicable" BOOLEAN NOT NULL DEFAULT true,
    "feature_text" TEXT,
    "feature_crisp_value" TEXT,
    "score_override" INTEGER,
    "order_override" INTEGER,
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
CREATE INDEX "insurer_sub_product_variant_g_insurer_id_g_sub_product_id_idx" ON "insurer_sub_product_variant"("g_insurer_id", "g_sub_product_id");

-- CreateIndex
CREATE INDEX "insurer_sub_product_variant_is_active_idx" ON "insurer_sub_product_variant"("is_active");

-- CreateIndex
CREATE INDEX "insurer_sub_product_variant_is_deleted_idx" ON "insurer_sub_product_variant"("is_deleted");

-- CreateIndex
CREATE INDEX "insurer_feature_g_feature_id_idx" ON "insurer_feature"("g_feature_id");

-- CreateIndex
CREATE INDEX "insurer_feature_g_insurer_id_g_sub_product_id_idx" ON "insurer_feature"("g_insurer_id", "g_sub_product_id");

-- CreateIndex
CREATE INDEX "insurer_feature_is_active_is_deleted_idx" ON "insurer_feature"("is_active", "is_deleted");

-- AddForeignKey
ALTER TABLE "insurer_feature" ADD CONSTRAINT "insurer_feature_i_plan_variant_id_fkey" FOREIGN KEY ("i_plan_variant_id") REFERENCES "insurer_sub_product_variant"("id") ON DELETE SET NULL ON UPDATE CASCADE;
