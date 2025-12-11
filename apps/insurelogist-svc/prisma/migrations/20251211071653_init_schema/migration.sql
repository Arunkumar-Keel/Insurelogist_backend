-- CreateEnum
CREATE TYPE "ContactType" AS ENUM ('email', 'phone', 'mobile', 'alternate_mobile', 'fax', 'whatsapp', 'website', 'other');

-- CreateTable
CREATE TABLE "key_value_category" (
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

    CONSTRAINT "key_value_category_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "category_relation" (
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

    CONSTRAINT "category_relation_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "key_value_store" (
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

    CONSTRAINT "key_value_store_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "entity_type" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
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

    CONSTRAINT "entity_type_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "address" (
    "id" TEXT NOT NULL,
    "address_line1" TEXT NOT NULL,
    "address_line2" TEXT,
    "landmark" TEXT,
    "pincode_id" TEXT NOT NULL,
    "city_id" TEXT NOT NULL,
    "latitude" DOUBLE PRECISION,
    "longitude" DOUBLE PRECISION,
    "address_type_id" TEXT,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "is_deleted" BOOLEAN NOT NULL DEFAULT false,
    "created_by" TEXT,
    "updated_by" TEXT,
    "deleted_by" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    "deleted_at" TIMESTAMP(3),

    CONSTRAINT "address_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "address_mapping" (
    "id" TEXT NOT NULL,
    "address_id" TEXT NOT NULL,
    "entity_id" TEXT NOT NULL,
    "entity_type_id" TEXT NOT NULL,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "is_deleted" BOOLEAN NOT NULL DEFAULT false,
    "created_by" TEXT,
    "updated_by" TEXT,
    "deleted_by" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    "deleted_at" TIMESTAMP(3),

    CONSTRAINT "address_mapping_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "contacts" (
    "id" TEXT NOT NULL,
    "entity_type_id" TEXT NOT NULL,
    "entity_id" TEXT NOT NULL,
    "contact_type" "ContactType" NOT NULL,
    "value" TEXT NOT NULL,
    "primary" BOOLEAN NOT NULL DEFAULT false,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "is_deleted" BOOLEAN NOT NULL DEFAULT false,
    "created_by" TEXT,
    "updated_by" TEXT,
    "deleted_by" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    "deleted_at" TIMESTAMP(3),

    CONSTRAINT "contacts_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "leads" (
    "id" TEXT NOT NULL,
    "first_name" TEXT NOT NULL,
    "last_name" TEXT NOT NULL,
    "date_of_birth" TIMESTAMP(3),
    "source_type_id" TEXT NOT NULL,
    "posp_id" TEXT NOT NULL,
    "status_id" TEXT NOT NULL,
    "status_updated_at" TIMESTAMP(3),
    "g_product_id" TEXT NOT NULL,
    "g_sub_product" TEXT NOT NULL,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "is_deleted" BOOLEAN NOT NULL DEFAULT false,
    "created_by" TEXT,
    "updated_by" TEXT,
    "deleted_by" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    "deleted_at" TIMESTAMP(3),

    CONSTRAINT "leads_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "key_value_category_is_active_idx" ON "key_value_category"("is_active");

-- CreateIndex
CREATE INDEX "key_value_category_is_deleted_idx" ON "key_value_category"("is_deleted");

-- CreateIndex
CREATE INDEX "category_relation_is_active_idx" ON "category_relation"("is_active");

-- CreateIndex
CREATE INDEX "category_relation_is_deleted_idx" ON "category_relation"("is_deleted");

-- CreateIndex
CREATE INDEX "key_value_store_category_id_parent_key_id_idx" ON "key_value_store"("category_id", "parent_key_id");

-- CreateIndex
CREATE INDEX "key_value_store_category_id_idx" ON "key_value_store"("category_id");

-- CreateIndex
CREATE INDEX "key_value_store_is_active_idx" ON "key_value_store"("is_active");

-- CreateIndex
CREATE INDEX "key_value_store_is_deleted_idx" ON "key_value_store"("is_deleted");

-- CreateIndex
CREATE INDEX "key_value_store_sort_order_idx" ON "key_value_store"("sort_order");

-- CreateIndex
CREATE INDEX "entity_type_is_active_idx" ON "entity_type"("is_active");

-- CreateIndex
CREATE INDEX "entity_type_is_deleted_idx" ON "entity_type"("is_deleted");

-- CreateIndex
CREATE INDEX "address_pincode_id_city_id_address_type_id_idx" ON "address"("pincode_id", "city_id", "address_type_id");

-- CreateIndex
CREATE INDEX "address_is_active_idx" ON "address"("is_active");

-- CreateIndex
CREATE INDEX "address_is_deleted_idx" ON "address"("is_deleted");

-- CreateIndex
CREATE INDEX "address_mapping_entity_id_entity_type_id_idx" ON "address_mapping"("entity_id", "entity_type_id");

-- CreateIndex
CREATE INDEX "address_mapping_is_active_idx" ON "address_mapping"("is_active");

-- CreateIndex
CREATE INDEX "address_mapping_is_deleted_idx" ON "address_mapping"("is_deleted");

-- CreateIndex
CREATE INDEX "contacts_is_active_idx" ON "contacts"("is_active");

-- CreateIndex
CREATE INDEX "contacts_is_deleted_idx" ON "contacts"("is_deleted");

-- CreateIndex
CREATE INDEX "leads_status_id_idx" ON "leads"("status_id");

-- CreateIndex
CREATE INDEX "leads_posp_id_idx" ON "leads"("posp_id");

-- CreateIndex
CREATE INDEX "leads_source_type_id_idx" ON "leads"("source_type_id");

-- CreateIndex
CREATE INDEX "leads_g_product_id_idx" ON "leads"("g_product_id");

-- CreateIndex
CREATE INDEX "leads_g_sub_product_idx" ON "leads"("g_sub_product");

-- CreateIndex
CREATE INDEX "leads_created_at_idx" ON "leads"("created_at");

-- CreateIndex
CREATE INDEX "leads_status_updated_at_idx" ON "leads"("status_updated_at");

-- CreateIndex
CREATE INDEX "leads_status_id_g_product_id_g_sub_product_idx" ON "leads"("status_id", "g_product_id", "g_sub_product");

-- CreateIndex
CREATE INDEX "leads_posp_id_status_id_idx" ON "leads"("posp_id", "status_id");

-- CreateIndex
CREATE INDEX "leads_status_id_created_at_idx" ON "leads"("status_id", "created_at");

-- AddForeignKey
ALTER TABLE "category_relation" ADD CONSTRAINT "category_relation_child_category_id_fkey" FOREIGN KEY ("child_category_id") REFERENCES "key_value_category"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "category_relation" ADD CONSTRAINT "category_relation_parent_category_id_fkey" FOREIGN KEY ("parent_category_id") REFERENCES "key_value_category"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "key_value_store" ADD CONSTRAINT "key_value_store_category_id_fkey" FOREIGN KEY ("category_id") REFERENCES "key_value_category"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "key_value_store" ADD CONSTRAINT "key_value_store_parent_key_id_fkey" FOREIGN KEY ("parent_key_id") REFERENCES "key_value_store"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "address_mapping" ADD CONSTRAINT "address_mapping_address_id_fkey" FOREIGN KEY ("address_id") REFERENCES "address"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "address_mapping" ADD CONSTRAINT "address_mapping_entity_type_id_fkey" FOREIGN KEY ("entity_type_id") REFERENCES "entity_type"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "contacts" ADD CONSTRAINT "contacts_entity_type_id_fkey" FOREIGN KEY ("entity_type_id") REFERENCES "entity_type"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
