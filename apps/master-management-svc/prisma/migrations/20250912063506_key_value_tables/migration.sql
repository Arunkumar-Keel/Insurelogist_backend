-- CreateTable
CREATE TABLE "public"."key_value_category" (
    "id" BIGSERIAL NOT NULL,
    "category_name" TEXT NOT NULL,
    "description" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "key_value_category_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."key_value_entity" (
    "id" BIGSERIAL NOT NULL,
    "entity_type" TEXT NOT NULL,
    "reference_id" BIGINT NOT NULL,
    "description" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "key_value_entity_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."key_value_store" (
    "id" BIGSERIAL NOT NULL,
    "category_id" BIGINT NOT NULL,
    "entity_id" BIGINT,
    "key_name" TEXT NOT NULL,
    "value_text" TEXT,
    "value_number" DECIMAL(65,30),
    "value_boolean" BOOLEAN,
    "value_json" JSONB,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "key_value_store_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "key_value_category_category_name_key" ON "public"."key_value_category"("category_name");

-- CreateIndex
CREATE INDEX "key_value_entity_entity_type_reference_id_idx" ON "public"."key_value_entity"("entity_type", "reference_id");

-- CreateIndex
CREATE INDEX "key_value_store_category_id_entity_id_idx" ON "public"."key_value_store"("category_id", "entity_id");

-- CreateIndex
CREATE INDEX "key_value_store_category_id_key_name_idx" ON "public"."key_value_store"("category_id", "key_name");

-- CreateIndex
CREATE UNIQUE INDEX "key_value_store_category_id_entity_id_key_name_key" ON "public"."key_value_store"("category_id", "entity_id", "key_name");

-- AddForeignKey
ALTER TABLE "public"."key_value_store" ADD CONSTRAINT "key_value_store_category_id_fkey" FOREIGN KEY ("category_id") REFERENCES "public"."key_value_category"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."key_value_store" ADD CONSTRAINT "key_value_store_entity_id_fkey" FOREIGN KEY ("entity_id") REFERENCES "public"."key_value_entity"("id") ON DELETE SET NULL ON UPDATE CASCADE;
