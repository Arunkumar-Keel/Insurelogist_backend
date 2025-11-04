-- CreateEnum
CREATE TYPE "ContactType" AS ENUM ('email', 'phone', 'mobile', 'fax', 'whatsapp', 'website', 'other');

-- CreateTable
CREATE TABLE "general_country" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "display_name" TEXT NOT NULL,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "is_deleted" BOOLEAN NOT NULL DEFAULT false,
    "created_by" TEXT,
    "updated_by" TEXT,
    "deleted_by" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    "deleted_at" TIMESTAMP(3),

    CONSTRAINT "general_country_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "general_state" (
    "id" TEXT NOT NULL,
    "country_id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "display_name" TEXT NOT NULL,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "is_deleted" BOOLEAN NOT NULL DEFAULT false,
    "created_by" TEXT,
    "updated_by" TEXT,
    "deleted_by" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    "deleted_at" TIMESTAMP(3),

    CONSTRAINT "general_state_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "general_district" (
    "id" TEXT NOT NULL,
    "state_id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "display_name" TEXT NOT NULL,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "is_deleted" BOOLEAN NOT NULL DEFAULT false,
    "created_by" TEXT,
    "updated_by" TEXT,
    "deleted_by" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    "deleted_at" TIMESTAMP(3),

    CONSTRAINT "general_district_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "general_city" (
    "id" TEXT NOT NULL,
    "district_id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "display_name" TEXT NOT NULL,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "is_deleted" BOOLEAN NOT NULL DEFAULT false,
    "created_by" TEXT,
    "updated_by" TEXT,
    "deleted_by" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    "deleted_at" TIMESTAMP(3),

    CONSTRAINT "general_city_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "general_pincode" (
    "id" TEXT NOT NULL,
    "city_id" TEXT NOT NULL,
    "pincode" TEXT NOT NULL,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "is_deleted" BOOLEAN NOT NULL DEFAULT false,
    "created_by" TEXT,
    "updated_by" TEXT,
    "deleted_by" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    "deleted_at" TIMESTAMP(3),

    CONSTRAINT "general_pincode_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "general_address" (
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

    CONSTRAINT "general_address_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "general_entity_type" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "is_deleted" BOOLEAN NOT NULL DEFAULT false,
    "created_by" TEXT,
    "updated_by" TEXT,
    "deleted_by" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    "deleted_at" TIMESTAMP(3),

    CONSTRAINT "general_entity_type_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "general_address_mapping" (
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

    CONSTRAINT "general_address_mapping_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "general_bank" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "is_deleted" BOOLEAN NOT NULL DEFAULT false,
    "created_by" TEXT,
    "updated_by" TEXT,
    "deleted_by" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    "deleted_at" TIMESTAMP(3),

    CONSTRAINT "general_bank_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "general_bank_branch" (
    "id" TEXT NOT NULL,
    "bank_id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "is_deleted" BOOLEAN NOT NULL DEFAULT false,
    "created_by" TEXT,
    "updated_by" TEXT,
    "deleted_by" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    "deleted_at" TIMESTAMP(3),

    CONSTRAINT "general_bank_branch_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "general_key_value_category" (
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

    CONSTRAINT "general_key_value_category_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "general_category_relation" (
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

    CONSTRAINT "general_category_relation_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "general_key_value_store" (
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

    CONSTRAINT "general_key_value_store_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "general_insurer" (
    "id" TEXT NOT NULL,
    "company_name" TEXT NOT NULL,
    "company_code" TEXT,
    "company_type" TEXT,
    "website_url" TEXT,
    "sort_order" INTEGER NOT NULL DEFAULT 0,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "is_deleted" BOOLEAN NOT NULL DEFAULT false,
    "created_by" TEXT,
    "updated_by" TEXT,
    "deleted_by" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    "deleted_at" TIMESTAMP(3),

    CONSTRAINT "general_insurer_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "general_financer_list" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "sort_order" INTEGER NOT NULL DEFAULT 0,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "is_deleted" BOOLEAN NOT NULL DEFAULT false,
    "created_by" TEXT,
    "updated_by" TEXT,
    "deleted_by" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    "deleted_at" TIMESTAMP(3),

    CONSTRAINT "general_financer_list_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "general_contact" (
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

    CONSTRAINT "general_contact_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "general_addon" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "auto_apply" BOOLEAN NOT NULL DEFAULT false,
    "mandatory" BOOLEAN NOT NULL DEFAULT false,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "is_deleted" BOOLEAN NOT NULL DEFAULT false,
    "created_by" TEXT,
    "updated_by" TEXT,
    "deleted_by" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    "deleted_at" TIMESTAMP(3),

    CONSTRAINT "general_addon_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "general_coverage" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "coverage_type_id" TEXT NOT NULL,
    "auto_apply" BOOLEAN NOT NULL DEFAULT false,
    "mandatory" BOOLEAN NOT NULL DEFAULT false,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "is_deleted" BOOLEAN NOT NULL DEFAULT false,
    "created_by" TEXT,
    "updated_by" TEXT,
    "deleted_by" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    "deleted_at" TIMESTAMP(3),

    CONSTRAINT "general_coverage_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "general_discount" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "maxLimit" DECIMAL(10,2),
    "auto_apply" BOOLEAN NOT NULL DEFAULT false,
    "mandatory" BOOLEAN NOT NULL DEFAULT false,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "is_deleted" BOOLEAN NOT NULL DEFAULT false,
    "created_by" TEXT,
    "updated_by" TEXT,
    "deleted_by" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    "deleted_at" TIMESTAMP(3),

    CONSTRAINT "general_discount_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "general_product_coverage_map" (
    "id" TEXT NOT NULL,
    "product_id" TEXT NOT NULL,
    "coverage_id" TEXT NOT NULL,
    "policy_type_id" TEXT NOT NULL,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "is_deleted" BOOLEAN NOT NULL DEFAULT false,
    "created_by" TEXT,
    "updated_by" TEXT,
    "deleted_by" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    "deleted_at" TIMESTAMP(3),

    CONSTRAINT "general_product_coverage_map_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "general_product_addon_map" (
    "id" TEXT NOT NULL,
    "product_id" TEXT NOT NULL,
    "addon_id" TEXT NOT NULL,
    "policy_type_id" TEXT NOT NULL,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "is_deleted" BOOLEAN NOT NULL DEFAULT false,
    "created_by" TEXT,
    "updated_by" TEXT,
    "deleted_by" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    "deleted_at" TIMESTAMP(3),

    CONSTRAINT "general_product_addon_map_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "general_product_discount_map" (
    "id" TEXT NOT NULL,
    "product_id" TEXT NOT NULL,
    "discount_id" TEXT NOT NULL,
    "policy_type_id" TEXT NOT NULL,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "is_deleted" BOOLEAN NOT NULL DEFAULT false,
    "created_by" TEXT,
    "updated_by" TEXT,
    "deleted_by" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    "deleted_at" TIMESTAMP(3),

    CONSTRAINT "general_product_discount_map_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "motor_make" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "logo" TEXT,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "is_deleted" BOOLEAN NOT NULL DEFAULT false,
    "created_by" TEXT,
    "updated_by" TEXT,
    "deleted_by" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    "deleted_at" TIMESTAMP(3),

    CONSTRAINT "motor_make_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "motor_model" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "motor_category_id" TEXT NOT NULL,
    "motor_make_id" TEXT NOT NULL,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "is_deleted" BOOLEAN NOT NULL DEFAULT false,
    "created_by" TEXT,
    "updated_by" TEXT,
    "deleted_by" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    "deleted_at" TIMESTAMP(3),

    CONSTRAINT "motor_model_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "motor_variant" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "motor_category_id" TEXT NOT NULL,
    "motor_model_id" TEXT NOT NULL,
    "normalized_mmv" TEXT NOT NULL DEFAULT '',
    "fuel_type_id" TEXT NOT NULL,
    "body_type_id" TEXT NOT NULL,
    "body_style_id" TEXT,
    "engine_capacity" INTEGER NOT NULL,
    "seat_capacity" INTEGER NOT NULL,
    "carrying_capacity" INTEGER NOT NULL,
    "iib_code" INTEGER,
    "wheels" INTEGER,
    "launch_year" INTEGER,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "is_deleted" BOOLEAN NOT NULL DEFAULT false,
    "created_by" TEXT,
    "updated_by" TEXT,
    "deleted_by" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    "deleted_at" TIMESTAMP(3),

    CONSTRAINT "motor_variant_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "motor_rto" (
    "id" TEXT NOT NULL,
    "city_id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "display_name" TEXT NOT NULL,
    "rto_code" TEXT NOT NULL,
    "rto_region" TEXT NOT NULL,
    "rto_zone" TEXT NOT NULL,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "is_deleted" BOOLEAN NOT NULL DEFAULT false,
    "created_by" TEXT,
    "updated_by" TEXT,
    "deleted_by" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    "deleted_at" TIMESTAMP(3),

    CONSTRAINT "motor_rto_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "motor_body_type" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "is_deleted" BOOLEAN NOT NULL DEFAULT false,
    "created_by" TEXT,
    "updated_by" TEXT,
    "deleted_by" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    "deleted_at" TIMESTAMP(3),

    CONSTRAINT "motor_body_type_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "motor_body_style" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "motor_body_type_id" TEXT NOT NULL,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "is_deleted" BOOLEAN NOT NULL DEFAULT false,
    "created_by" TEXT,
    "updated_by" TEXT,
    "deleted_by" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    "deleted_at" TIMESTAMP(3),

    CONSTRAINT "motor_body_style_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "motor_key_value_category" (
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

    CONSTRAINT "motor_key_value_category_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "motor_category_relation" (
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

    CONSTRAINT "motor_category_relation_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "motor_key_value_store" (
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

    CONSTRAINT "motor_key_value_store_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "audit_logs" (
    "id" TEXT NOT NULL,
    "userId" TEXT,
    "action" TEXT NOT NULL,
    "entity" TEXT NOT NULL,
    "ip" TEXT,
    "message" JSONB,
    "userAgent" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "audit_logs_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "general_country_is_active_idx" ON "general_country"("is_active");

-- CreateIndex
CREATE INDEX "general_country_is_deleted_idx" ON "general_country"("is_deleted");

-- CreateIndex
CREATE UNIQUE INDEX "general_country_name_code_is_deleted_key" ON "general_country"("name", "code", "is_deleted");

-- CreateIndex
CREATE INDEX "general_state_country_id_idx" ON "general_state"("country_id");

-- CreateIndex
CREATE INDEX "general_state_is_active_idx" ON "general_state"("is_active");

-- CreateIndex
CREATE INDEX "general_state_is_deleted_idx" ON "general_state"("is_deleted");

-- CreateIndex
CREATE UNIQUE INDEX "general_state_country_id_name_is_deleted_key" ON "general_state"("country_id", "name", "is_deleted");

-- CreateIndex
CREATE UNIQUE INDEX "general_state_country_id_code_is_deleted_key" ON "general_state"("country_id", "code", "is_deleted");

-- CreateIndex
CREATE INDEX "general_district_state_id_idx" ON "general_district"("state_id");

-- CreateIndex
CREATE INDEX "general_district_is_active_idx" ON "general_district"("is_active");

-- CreateIndex
CREATE INDEX "general_district_is_deleted_idx" ON "general_district"("is_deleted");

-- CreateIndex
CREATE UNIQUE INDEX "general_district_state_id_name_is_deleted_key" ON "general_district"("state_id", "name", "is_deleted");

-- CreateIndex
CREATE INDEX "general_city_district_id_idx" ON "general_city"("district_id");

-- CreateIndex
CREATE INDEX "general_city_is_active_idx" ON "general_city"("is_active");

-- CreateIndex
CREATE INDEX "general_city_is_deleted_idx" ON "general_city"("is_deleted");

-- CreateIndex
CREATE UNIQUE INDEX "general_city_district_id_name_is_deleted_key" ON "general_city"("district_id", "name", "is_deleted");

-- CreateIndex
CREATE INDEX "general_pincode_city_id_idx" ON "general_pincode"("city_id");

-- CreateIndex
CREATE INDEX "general_pincode_is_active_idx" ON "general_pincode"("is_active");

-- CreateIndex
CREATE INDEX "general_pincode_is_deleted_idx" ON "general_pincode"("is_deleted");

-- CreateIndex
CREATE UNIQUE INDEX "general_pincode_pincode_city_id_is_deleted_key" ON "general_pincode"("pincode", "city_id", "is_deleted");

-- CreateIndex
CREATE INDEX "general_address_pincode_id_city_id_address_type_id_idx" ON "general_address"("pincode_id", "city_id", "address_type_id");

-- CreateIndex
CREATE INDEX "general_address_is_active_idx" ON "general_address"("is_active");

-- CreateIndex
CREATE INDEX "general_address_is_deleted_idx" ON "general_address"("is_deleted");

-- CreateIndex
CREATE INDEX "general_entity_type_is_active_idx" ON "general_entity_type"("is_active");

-- CreateIndex
CREATE INDEX "general_entity_type_is_deleted_idx" ON "general_entity_type"("is_deleted");

-- CreateIndex
CREATE UNIQUE INDEX "general_entity_type_name_is_deleted_key" ON "general_entity_type"("name", "is_deleted");

-- CreateIndex
CREATE INDEX "general_address_mapping_entity_id_entity_type_id_idx" ON "general_address_mapping"("entity_id", "entity_type_id");

-- CreateIndex
CREATE INDEX "general_address_mapping_is_active_idx" ON "general_address_mapping"("is_active");

-- CreateIndex
CREATE INDEX "general_address_mapping_is_deleted_idx" ON "general_address_mapping"("is_deleted");

-- CreateIndex
CREATE UNIQUE INDEX "general_address_mapping_entity_id_entity_type_id_address_id_key" ON "general_address_mapping"("entity_id", "entity_type_id", "address_id", "is_deleted");

-- CreateIndex
CREATE INDEX "general_bank_is_active_idx" ON "general_bank"("is_active");

-- CreateIndex
CREATE INDEX "general_bank_is_deleted_idx" ON "general_bank"("is_deleted");

-- CreateIndex
CREATE UNIQUE INDEX "general_bank_name_is_deleted_key" ON "general_bank"("name", "is_deleted");

-- CreateIndex
CREATE INDEX "general_bank_branch_is_active_idx" ON "general_bank_branch"("is_active");

-- CreateIndex
CREATE INDEX "general_bank_branch_is_deleted_idx" ON "general_bank_branch"("is_deleted");

-- CreateIndex
CREATE UNIQUE INDEX "general_bank_branch_bank_id_name_code_is_deleted_key" ON "general_bank_branch"("bank_id", "name", "code", "is_deleted");

-- CreateIndex
CREATE INDEX "general_key_value_category_is_active_idx" ON "general_key_value_category"("is_active");

-- CreateIndex
CREATE INDEX "general_key_value_category_is_deleted_idx" ON "general_key_value_category"("is_deleted");

-- CreateIndex
CREATE UNIQUE INDEX "general_key_value_category_category_name_is_deleted_key" ON "general_key_value_category"("category_name", "is_deleted");

-- CreateIndex
CREATE INDEX "general_category_relation_is_active_idx" ON "general_category_relation"("is_active");

-- CreateIndex
CREATE INDEX "general_category_relation_is_deleted_idx" ON "general_category_relation"("is_deleted");

-- CreateIndex
CREATE UNIQUE INDEX "general_category_relation_child_category_id_parent_category_key" ON "general_category_relation"("child_category_id", "parent_category_id", "is_deleted");

-- CreateIndex
CREATE INDEX "general_key_value_store_category_id_parent_key_id_idx" ON "general_key_value_store"("category_id", "parent_key_id");

-- CreateIndex
CREATE INDEX "general_key_value_store_category_id_idx" ON "general_key_value_store"("category_id");

-- CreateIndex
CREATE INDEX "general_key_value_store_is_active_idx" ON "general_key_value_store"("is_active");

-- CreateIndex
CREATE INDEX "general_key_value_store_is_deleted_idx" ON "general_key_value_store"("is_deleted");

-- CreateIndex
CREATE INDEX "general_key_value_store_sort_order_idx" ON "general_key_value_store"("sort_order");

-- CreateIndex
CREATE UNIQUE INDEX "general_key_value_store_category_id_key_name_is_deleted_key" ON "general_key_value_store"("category_id", "key_name", "is_deleted");

-- CreateIndex
CREATE INDEX "general_insurer_company_name_idx" ON "general_insurer"("company_name");

-- CreateIndex
CREATE INDEX "general_insurer_is_active_idx" ON "general_insurer"("is_active");

-- CreateIndex
CREATE INDEX "general_insurer_is_deleted_idx" ON "general_insurer"("is_deleted");

-- CreateIndex
CREATE INDEX "general_insurer_sort_order_idx" ON "general_insurer"("sort_order");

-- CreateIndex
CREATE UNIQUE INDEX "general_insurer_company_name_is_deleted_key" ON "general_insurer"("company_name", "is_deleted");

-- CreateIndex
CREATE INDEX "general_financer_list_is_active_idx" ON "general_financer_list"("is_active");

-- CreateIndex
CREATE INDEX "general_financer_list_is_deleted_idx" ON "general_financer_list"("is_deleted");

-- CreateIndex
CREATE INDEX "general_financer_list_sort_order_idx" ON "general_financer_list"("sort_order");

-- CreateIndex
CREATE UNIQUE INDEX "general_financer_list_name_is_deleted_key" ON "general_financer_list"("name", "is_deleted");

-- CreateIndex
CREATE INDEX "general_contact_is_active_idx" ON "general_contact"("is_active");

-- CreateIndex
CREATE INDEX "general_contact_is_deleted_idx" ON "general_contact"("is_deleted");

-- CreateIndex
CREATE UNIQUE INDEX "general_contact_entity_type_id_entity_id_contact_type_value_key" ON "general_contact"("entity_type_id", "entity_id", "contact_type", "value", "is_deleted");

-- CreateIndex
CREATE UNIQUE INDEX "general_contact_entity_type_id_entity_id_contact_type_prima_key" ON "general_contact"("entity_type_id", "entity_id", "contact_type", "primary", "is_deleted");

-- CreateIndex
CREATE INDEX "general_addon_is_active_idx" ON "general_addon"("is_active");

-- CreateIndex
CREATE INDEX "general_addon_is_deleted_idx" ON "general_addon"("is_deleted");

-- CreateIndex
CREATE UNIQUE INDEX "general_addon_name_is_deleted_key" ON "general_addon"("name", "is_deleted");

-- CreateIndex
CREATE INDEX "general_coverage_coverage_type_id_idx" ON "general_coverage"("coverage_type_id");

-- CreateIndex
CREATE INDEX "general_coverage_is_active_idx" ON "general_coverage"("is_active");

-- CreateIndex
CREATE INDEX "general_coverage_is_deleted_idx" ON "general_coverage"("is_deleted");

-- CreateIndex
CREATE UNIQUE INDEX "general_coverage_name_is_deleted_key" ON "general_coverage"("name", "is_deleted");

-- CreateIndex
CREATE INDEX "general_discount_is_active_idx" ON "general_discount"("is_active");

-- CreateIndex
CREATE INDEX "general_discount_is_deleted_idx" ON "general_discount"("is_deleted");

-- CreateIndex
CREATE UNIQUE INDEX "general_discount_name_is_deleted_key" ON "general_discount"("name", "is_deleted");

-- CreateIndex
CREATE INDEX "general_product_coverage_map_is_active_idx" ON "general_product_coverage_map"("is_active");

-- CreateIndex
CREATE INDEX "general_product_coverage_map_is_deleted_idx" ON "general_product_coverage_map"("is_deleted");

-- CreateIndex
CREATE UNIQUE INDEX "general_product_coverage_map_product_id_coverage_id_is_dele_key" ON "general_product_coverage_map"("product_id", "coverage_id", "is_deleted");

-- CreateIndex
CREATE INDEX "general_product_addon_map_is_active_idx" ON "general_product_addon_map"("is_active");

-- CreateIndex
CREATE INDEX "general_product_addon_map_is_deleted_idx" ON "general_product_addon_map"("is_deleted");

-- CreateIndex
CREATE UNIQUE INDEX "general_product_addon_map_product_id_addon_id_is_deleted_key" ON "general_product_addon_map"("product_id", "addon_id", "is_deleted");

-- CreateIndex
CREATE INDEX "general_product_discount_map_is_active_idx" ON "general_product_discount_map"("is_active");

-- CreateIndex
CREATE INDEX "general_product_discount_map_is_deleted_idx" ON "general_product_discount_map"("is_deleted");

-- CreateIndex
CREATE UNIQUE INDEX "general_product_discount_map_product_id_discount_id_is_dele_key" ON "general_product_discount_map"("product_id", "discount_id", "is_deleted");

-- CreateIndex
CREATE INDEX "motor_make_is_active_idx" ON "motor_make"("is_active");

-- CreateIndex
CREATE INDEX "motor_make_is_deleted_idx" ON "motor_make"("is_deleted");

-- CreateIndex
CREATE UNIQUE INDEX "motor_make_name_is_deleted_key" ON "motor_make"("name", "is_deleted");

-- CreateIndex
CREATE INDEX "motor_model_motor_category_id_idx" ON "motor_model"("motor_category_id");

-- CreateIndex
CREATE INDEX "motor_model_motor_make_id_idx" ON "motor_model"("motor_make_id");

-- CreateIndex
CREATE INDEX "motor_model_is_active_idx" ON "motor_model"("is_active");

-- CreateIndex
CREATE INDEX "motor_model_is_deleted_idx" ON "motor_model"("is_deleted");

-- CreateIndex
CREATE UNIQUE INDEX "motor_model_name_motor_make_id_is_deleted_key" ON "motor_model"("name", "motor_make_id", "is_deleted");

-- CreateIndex
CREATE INDEX "motor_variant_motor_category_id_idx" ON "motor_variant"("motor_category_id");

-- CreateIndex
CREATE INDEX "motor_variant_normalized_mmv_idx" ON "motor_variant"("normalized_mmv");

-- CreateIndex
CREATE INDEX "motor_variant_motor_model_id_idx" ON "motor_variant"("motor_model_id");

-- CreateIndex
CREATE INDEX "motor_variant_body_type_id_idx" ON "motor_variant"("body_type_id");

-- CreateIndex
CREATE INDEX "motor_variant_body_style_id_idx" ON "motor_variant"("body_style_id");

-- CreateIndex
CREATE INDEX "motor_variant_is_active_idx" ON "motor_variant"("is_active");

-- CreateIndex
CREATE INDEX "motor_variant_is_deleted_idx" ON "motor_variant"("is_deleted");

-- CreateIndex
CREATE UNIQUE INDEX "motor_variant_name_motor_model_id_is_deleted_key" ON "motor_variant"("name", "motor_model_id", "is_deleted");

-- CreateIndex
CREATE INDEX "motor_rto_city_id_idx" ON "motor_rto"("city_id");

-- CreateIndex
CREATE INDEX "motor_rto_rto_region_idx" ON "motor_rto"("rto_region");

-- CreateIndex
CREATE INDEX "motor_rto_rto_zone_idx" ON "motor_rto"("rto_zone");

-- CreateIndex
CREATE INDEX "motor_rto_is_active_idx" ON "motor_rto"("is_active");

-- CreateIndex
CREATE INDEX "motor_rto_is_deleted_idx" ON "motor_rto"("is_deleted");

-- CreateIndex
CREATE UNIQUE INDEX "motor_rto_name_is_deleted_key" ON "motor_rto"("name", "is_deleted");

-- CreateIndex
CREATE INDEX "motor_body_type_is_active_idx" ON "motor_body_type"("is_active");

-- CreateIndex
CREATE INDEX "motor_body_type_is_deleted_idx" ON "motor_body_type"("is_deleted");

-- CreateIndex
CREATE UNIQUE INDEX "motor_body_type_name_is_deleted_key" ON "motor_body_type"("name", "is_deleted");

-- CreateIndex
CREATE INDEX "motor_body_style_is_active_idx" ON "motor_body_style"("is_active");

-- CreateIndex
CREATE INDEX "motor_body_style_is_deleted_idx" ON "motor_body_style"("is_deleted");

-- CreateIndex
CREATE UNIQUE INDEX "motor_body_style_name_motor_body_type_id_is_deleted_key" ON "motor_body_style"("name", "motor_body_type_id", "is_deleted");

-- CreateIndex
CREATE INDEX "motor_key_value_category_is_active_idx" ON "motor_key_value_category"("is_active");

-- CreateIndex
CREATE INDEX "motor_key_value_category_is_deleted_idx" ON "motor_key_value_category"("is_deleted");

-- CreateIndex
CREATE UNIQUE INDEX "motor_key_value_category_category_name_is_deleted_key" ON "motor_key_value_category"("category_name", "is_deleted");

-- CreateIndex
CREATE INDEX "motor_category_relation_is_active_idx" ON "motor_category_relation"("is_active");

-- CreateIndex
CREATE INDEX "motor_category_relation_is_deleted_idx" ON "motor_category_relation"("is_deleted");

-- CreateIndex
CREATE UNIQUE INDEX "motor_category_relation_child_category_id_parent_category_i_key" ON "motor_category_relation"("child_category_id", "parent_category_id", "is_deleted");

-- CreateIndex
CREATE INDEX "motor_key_value_store_category_id_parent_key_id_idx" ON "motor_key_value_store"("category_id", "parent_key_id");

-- CreateIndex
CREATE INDEX "motor_key_value_store_category_id_idx" ON "motor_key_value_store"("category_id");

-- CreateIndex
CREATE INDEX "motor_key_value_store_is_active_idx" ON "motor_key_value_store"("is_active");

-- CreateIndex
CREATE INDEX "motor_key_value_store_is_deleted_idx" ON "motor_key_value_store"("is_deleted");

-- CreateIndex
CREATE INDEX "motor_key_value_store_sort_order_idx" ON "motor_key_value_store"("sort_order");

-- CreateIndex
CREATE UNIQUE INDEX "motor_key_value_store_category_id_key_name_is_deleted_key" ON "motor_key_value_store"("category_id", "key_name", "is_deleted");

-- AddForeignKey
ALTER TABLE "general_state" ADD CONSTRAINT "general_state_country_id_fkey" FOREIGN KEY ("country_id") REFERENCES "general_country"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "general_district" ADD CONSTRAINT "general_district_state_id_fkey" FOREIGN KEY ("state_id") REFERENCES "general_state"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "general_city" ADD CONSTRAINT "general_city_district_id_fkey" FOREIGN KEY ("district_id") REFERENCES "general_district"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "general_pincode" ADD CONSTRAINT "general_pincode_city_id_fkey" FOREIGN KEY ("city_id") REFERENCES "general_city"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "general_address" ADD CONSTRAINT "general_address_pincode_id_fkey" FOREIGN KEY ("pincode_id") REFERENCES "general_pincode"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "general_address" ADD CONSTRAINT "general_address_city_id_fkey" FOREIGN KEY ("city_id") REFERENCES "general_city"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "general_address_mapping" ADD CONSTRAINT "general_address_mapping_address_id_fkey" FOREIGN KEY ("address_id") REFERENCES "general_address"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "general_address_mapping" ADD CONSTRAINT "general_address_mapping_entity_type_id_fkey" FOREIGN KEY ("entity_type_id") REFERENCES "general_entity_type"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "general_address_mapping" ADD CONSTRAINT "general_address_mapping_entity_id_fkey" FOREIGN KEY ("entity_id") REFERENCES "general_bank_branch"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "general_bank_branch" ADD CONSTRAINT "general_bank_branch_bank_id_fkey" FOREIGN KEY ("bank_id") REFERENCES "general_bank"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "general_category_relation" ADD CONSTRAINT "general_category_relation_child_category_id_fkey" FOREIGN KEY ("child_category_id") REFERENCES "general_key_value_category"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "general_category_relation" ADD CONSTRAINT "general_category_relation_parent_category_id_fkey" FOREIGN KEY ("parent_category_id") REFERENCES "general_key_value_category"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "general_key_value_store" ADD CONSTRAINT "general_key_value_store_category_id_fkey" FOREIGN KEY ("category_id") REFERENCES "general_key_value_category"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "general_key_value_store" ADD CONSTRAINT "general_key_value_store_parent_key_id_fkey" FOREIGN KEY ("parent_key_id") REFERENCES "general_key_value_store"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "general_contact" ADD CONSTRAINT "general_contact_entity_type_id_fkey" FOREIGN KEY ("entity_type_id") REFERENCES "general_entity_type"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "general_coverage" ADD CONSTRAINT "general_coverage_coverage_type_id_fkey" FOREIGN KEY ("coverage_type_id") REFERENCES "general_key_value_store"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "general_product_coverage_map" ADD CONSTRAINT "general_product_coverage_map_product_id_fkey" FOREIGN KEY ("product_id") REFERENCES "general_key_value_store"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "general_product_coverage_map" ADD CONSTRAINT "general_product_coverage_map_policy_type_id_fkey" FOREIGN KEY ("policy_type_id") REFERENCES "general_key_value_store"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "general_product_coverage_map" ADD CONSTRAINT "general_product_coverage_map_coverage_id_fkey" FOREIGN KEY ("coverage_id") REFERENCES "general_coverage"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "general_product_addon_map" ADD CONSTRAINT "general_product_addon_map_product_id_fkey" FOREIGN KEY ("product_id") REFERENCES "general_key_value_store"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "general_product_addon_map" ADD CONSTRAINT "general_product_addon_map_policy_type_id_fkey" FOREIGN KEY ("policy_type_id") REFERENCES "general_key_value_store"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "general_product_addon_map" ADD CONSTRAINT "general_product_addon_map_addon_id_fkey" FOREIGN KEY ("addon_id") REFERENCES "general_addon"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "general_product_discount_map" ADD CONSTRAINT "general_product_discount_map_product_id_fkey" FOREIGN KEY ("product_id") REFERENCES "general_key_value_store"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "general_product_discount_map" ADD CONSTRAINT "general_product_discount_map_policy_type_id_fkey" FOREIGN KEY ("policy_type_id") REFERENCES "general_key_value_store"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "general_product_discount_map" ADD CONSTRAINT "general_product_discount_map_discount_id_fkey" FOREIGN KEY ("discount_id") REFERENCES "general_discount"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "motor_model" ADD CONSTRAINT "motor_model_motor_make_id_fkey" FOREIGN KEY ("motor_make_id") REFERENCES "motor_make"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "motor_model" ADD CONSTRAINT "motor_model_motor_category_id_fkey" FOREIGN KEY ("motor_category_id") REFERENCES "motor_key_value_store"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "motor_variant" ADD CONSTRAINT "motor_variant_motor_model_id_fkey" FOREIGN KEY ("motor_model_id") REFERENCES "motor_model"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "motor_variant" ADD CONSTRAINT "motor_variant_motor_category_id_fkey" FOREIGN KEY ("motor_category_id") REFERENCES "motor_key_value_store"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "motor_variant" ADD CONSTRAINT "motor_variant_fuel_type_id_fkey" FOREIGN KEY ("fuel_type_id") REFERENCES "motor_key_value_store"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "motor_variant" ADD CONSTRAINT "motor_variant_body_type_id_fkey" FOREIGN KEY ("body_type_id") REFERENCES "motor_body_type"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "motor_variant" ADD CONSTRAINT "motor_variant_body_style_id_fkey" FOREIGN KEY ("body_style_id") REFERENCES "motor_body_style"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "motor_rto" ADD CONSTRAINT "motor_rto_city_id_fkey" FOREIGN KEY ("city_id") REFERENCES "general_city"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "motor_rto" ADD CONSTRAINT "motor_rto_rto_region_fkey" FOREIGN KEY ("rto_region") REFERENCES "motor_key_value_store"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "motor_rto" ADD CONSTRAINT "motor_rto_rto_zone_fkey" FOREIGN KEY ("rto_zone") REFERENCES "motor_key_value_store"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "motor_body_style" ADD CONSTRAINT "motor_body_style_motor_body_type_id_fkey" FOREIGN KEY ("motor_body_type_id") REFERENCES "motor_body_type"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "motor_category_relation" ADD CONSTRAINT "motor_category_relation_child_category_id_fkey" FOREIGN KEY ("child_category_id") REFERENCES "motor_key_value_category"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "motor_category_relation" ADD CONSTRAINT "motor_category_relation_parent_category_id_fkey" FOREIGN KEY ("parent_category_id") REFERENCES "motor_key_value_category"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "motor_key_value_store" ADD CONSTRAINT "motor_key_value_store_category_id_fkey" FOREIGN KEY ("category_id") REFERENCES "motor_key_value_category"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "motor_key_value_store" ADD CONSTRAINT "motor_key_value_store_parent_key_id_fkey" FOREIGN KEY ("parent_key_id") REFERENCES "motor_key_value_store"("id") ON DELETE SET NULL ON UPDATE CASCADE;
