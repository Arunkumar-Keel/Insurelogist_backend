-- CreateTable
CREATE TABLE "health_key_value_category" (
    "id" TEXT NOT NULL,
    "category_name" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "description" TEXT,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "is_deleted" BOOLEAN NOT NULL DEFAULT false,
    "created_by" TEXT,
    "updated_by" TEXT,
    "deleted_by" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    "deleted_at" TIMESTAMP(3),

    CONSTRAINT "health_key_value_category_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "health_category_relation" (
    "id" TEXT NOT NULL,
    "child_category_id" TEXT NOT NULL,
    "parent_category_id" TEXT NOT NULL,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "is_deleted" BOOLEAN NOT NULL DEFAULT false,
    "created_by" TEXT,
    "updated_by" TEXT,
    "deleted_by" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    "deleted_at" TIMESTAMP(3),

    CONSTRAINT "health_category_relation_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "health_key_value_store" (
    "id" TEXT NOT NULL,
    "category_id" TEXT NOT NULL,
    "key_name" TEXT NOT NULL,
    "parent_key_id" TEXT,
    "sort_order" INTEGER NOT NULL DEFAULT 0,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "is_deleted" BOOLEAN NOT NULL DEFAULT false,
    "created_by" TEXT,
    "updated_by" TEXT,
    "deleted_by" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    "deleted_at" TIMESTAMP(3),

    CONSTRAINT "health_key_value_store_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "health_key_value_category_is_active_idx" ON "health_key_value_category"("is_active");

-- CreateIndex
CREATE INDEX "health_key_value_category_is_deleted_idx" ON "health_key_value_category"("is_deleted");

-- CreateIndex
CREATE INDEX "health_category_relation_is_active_idx" ON "health_category_relation"("is_active");

-- CreateIndex
CREATE INDEX "health_category_relation_is_deleted_idx" ON "health_category_relation"("is_deleted");

-- CreateIndex
CREATE INDEX "health_key_value_store_category_id_parent_key_id_idx" ON "health_key_value_store"("category_id", "parent_key_id");

-- CreateIndex
CREATE INDEX "health_key_value_store_category_id_idx" ON "health_key_value_store"("category_id");

-- CreateIndex
CREATE INDEX "health_key_value_store_is_active_idx" ON "health_key_value_store"("is_active");

-- CreateIndex
CREATE INDEX "health_key_value_store_is_deleted_idx" ON "health_key_value_store"("is_deleted");

-- CreateIndex
CREATE INDEX "health_key_value_store_sort_order_idx" ON "health_key_value_store"("sort_order");

-- AddForeignKey
ALTER TABLE "health_category_relation" ADD CONSTRAINT "health_category_relation_child_category_id_fkey" FOREIGN KEY ("child_category_id") REFERENCES "health_key_value_category"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "health_category_relation" ADD CONSTRAINT "health_category_relation_parent_category_id_fkey" FOREIGN KEY ("parent_category_id") REFERENCES "health_key_value_category"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "health_key_value_store" ADD CONSTRAINT "health_key_value_store_category_id_fkey" FOREIGN KEY ("category_id") REFERENCES "health_key_value_category"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "health_key_value_store" ADD CONSTRAINT "health_key_value_store_parent_key_id_fkey" FOREIGN KEY ("parent_key_id") REFERENCES "health_key_value_store"("id") ON DELETE SET NULL ON UPDATE CASCADE;
