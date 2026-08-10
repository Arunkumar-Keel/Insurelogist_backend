-- CreateTable
CREATE TABLE "general_feature_category" (
    "id" TEXT NOT NULL,
    "g_product_id" TEXT NOT NULL,
    "category_key" TEXT NOT NULL,
    "category_name" TEXT NOT NULL,
    "sort_order" INTEGER NOT NULL DEFAULT 0,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "is_deleted" BOOLEAN NOT NULL DEFAULT false,
    "created_by" TEXT,
    "updated_by" TEXT,
    "deleted_by" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    "deleted_at" TIMESTAMP(3),

    CONSTRAINT "general_feature_category_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "general_feature_master" (
    "id" TEXT NOT NULL,
    "g_product_id" TEXT NOT NULL,
    "category_id" TEXT NOT NULL,
    "feature_key" TEXT NOT NULL,
    "feature_name" TEXT NOT NULL,
    "default_score" INTEGER NOT NULL DEFAULT 0,
    "default_order" INTEGER NOT NULL DEFAULT 0,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "is_deleted" BOOLEAN NOT NULL DEFAULT false,
    "created_by" TEXT,
    "updated_by" TEXT,
    "deleted_by" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    "deleted_at" TIMESTAMP(3),

    CONSTRAINT "general_feature_master_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "general_feature_category_g_product_id_idx" ON "general_feature_category"("g_product_id");

-- CreateIndex
CREATE INDEX "general_feature_category_is_active_idx" ON "general_feature_category"("is_active");

-- CreateIndex
CREATE INDEX "general_feature_category_is_deleted_idx" ON "general_feature_category"("is_deleted");

-- CreateIndex
CREATE INDEX "general_feature_master_g_product_id_idx" ON "general_feature_master"("g_product_id");

-- CreateIndex
CREATE INDEX "general_feature_master_category_id_idx" ON "general_feature_master"("category_id");

-- CreateIndex
CREATE INDEX "general_feature_master_is_active_idx" ON "general_feature_master"("is_active");

-- CreateIndex
CREATE INDEX "general_feature_master_is_deleted_idx" ON "general_feature_master"("is_deleted");

-- AddForeignKey
ALTER TABLE "general_feature_master" ADD CONSTRAINT "general_feature_master_category_id_fkey" FOREIGN KEY ("category_id") REFERENCES "general_feature_category"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
