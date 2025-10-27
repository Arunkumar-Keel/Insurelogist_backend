-- CreateEnum
CREATE TYPE "BusinessType" AS ENUM ('tp', 'rollover');

-- CreateTable
CREATE TABLE "insurer_body_type" (
    "id" TEXT NOT NULL,
    "g_insurer_id" TEXT NOT NULL,
    "m_body_type_id" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "is_deleted" BOOLEAN NOT NULL DEFAULT false,
    "created_by" TEXT,
    "updated_by" TEXT,
    "deleted_by" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    "deleted_at" TIMESTAMP(3),

    CONSTRAINT "insurer_body_type_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "insurer_body_style" (
    "id" TEXT NOT NULL,
    "g_insurer_id" TEXT NOT NULL,
    "m_body_style_id" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "i_body_type_id" TEXT NOT NULL,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "is_deleted" BOOLEAN NOT NULL DEFAULT false,
    "created_by" TEXT,
    "updated_by" TEXT,
    "deleted_by" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    "deleted_at" TIMESTAMP(3),

    CONSTRAINT "insurer_body_style_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "insurer_make" (
    "id" TEXT NOT NULL,
    "g_insurer_id" TEXT NOT NULL,
    "m_make_id" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "is_deleted" BOOLEAN NOT NULL DEFAULT false,
    "created_by" TEXT,
    "updated_by" TEXT,
    "deleted_by" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    "deleted_at" TIMESTAMP(3),

    CONSTRAINT "insurer_make_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "insurer_model" (
    "id" TEXT NOT NULL,
    "g_insurer_id" TEXT NOT NULL,
    "m_model_id" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "i_make_id" TEXT NOT NULL,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "is_deleted" BOOLEAN NOT NULL DEFAULT false,
    "created_by" TEXT,
    "updated_by" TEXT,
    "deleted_by" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    "deleted_at" TIMESTAMP(3),

    CONSTRAINT "insurer_model_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "insurer_variant" (
    "id" TEXT NOT NULL,
    "g_insurer_id" TEXT NOT NULL,
    "m_variant_id" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "i_model_id" TEXT NOT NULL,
    "i_fuel_type_id" TEXT NOT NULL,
    "i_body_type_id" TEXT,
    "i_body_style_id" TEXT,
    "engine_capacity" INTEGER,
    "seat_capacity" INTEGER,
    "carrying_capacity" INTEGER,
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

    CONSTRAINT "insurer_variant_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "insurer_country" (
    "id" TEXT NOT NULL,
    "g_insurer_id" TEXT NOT NULL,
    "g_country_id" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "country_code" TEXT NOT NULL,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "is_deleted" BOOLEAN NOT NULL DEFAULT false,
    "created_by" TEXT,
    "updated_by" TEXT,
    "deleted_by" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    "deleted_at" TIMESTAMP(3),

    CONSTRAINT "insurer_country_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "insurer_state" (
    "id" TEXT NOT NULL,
    "g_insurer_id" TEXT NOT NULL,
    "g_state_id" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "state_code" TEXT NOT NULL,
    "i_country_id" TEXT NOT NULL,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "is_deleted" BOOLEAN NOT NULL DEFAULT false,
    "created_by" TEXT,
    "updated_by" TEXT,
    "deleted_by" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    "deleted_at" TIMESTAMP(3),

    CONSTRAINT "insurer_state_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "insurer_district" (
    "id" TEXT NOT NULL,
    "g_insurer_id" TEXT NOT NULL,
    "g_district_id" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "i_state_id" TEXT NOT NULL,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "is_deleted" BOOLEAN NOT NULL DEFAULT false,
    "created_by" TEXT,
    "updated_by" TEXT,
    "deleted_by" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    "deleted_at" TIMESTAMP(3),

    CONSTRAINT "insurer_district_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "insurer_city" (
    "id" TEXT NOT NULL,
    "g_insurer_id" TEXT NOT NULL,
    "g_city_id" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "i_district_id" TEXT NOT NULL,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "is_deleted" BOOLEAN NOT NULL DEFAULT false,
    "created_by" TEXT,
    "updated_by" TEXT,
    "deleted_by" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    "deleted_at" TIMESTAMP(3),

    CONSTRAINT "insurer_city_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "insurer_pincode" (
    "id" TEXT NOT NULL,
    "g_insurer_id" TEXT NOT NULL,
    "g_pincode_id" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "pin_code" TEXT NOT NULL,
    "i_city_id" TEXT NOT NULL,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "is_deleted" BOOLEAN NOT NULL DEFAULT false,
    "created_by" TEXT,
    "updated_by" TEXT,
    "deleted_by" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    "deleted_at" TIMESTAMP(3),

    CONSTRAINT "insurer_pincode_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "insurer_rto" (
    "id" TEXT NOT NULL,
    "g_insurer_id" TEXT NOT NULL,
    "m_rto_id" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "rto_code" TEXT NOT NULL,
    "rto_name" TEXT NOT NULL,
    "i_rto_region_id" TEXT,
    "i_rto_zone_id" TEXT,
    "i_city_id" TEXT NOT NULL,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "is_deleted" BOOLEAN NOT NULL DEFAULT false,
    "created_by" TEXT,
    "updated_by" TEXT,
    "deleted_by" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    "deleted_at" TIMESTAMP(3),

    CONSTRAINT "insurer_rto_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "insurer_bank" (
    "id" TEXT NOT NULL,
    "g_insurer_id" TEXT NOT NULL,
    "g_bank_id" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "is_deleted" BOOLEAN NOT NULL DEFAULT false,
    "created_by" TEXT,
    "updated_by" TEXT,
    "deleted_by" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    "deleted_at" TIMESTAMP(3),

    CONSTRAINT "insurer_bank_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "insurer_bank_branch" (
    "id" TEXT NOT NULL,
    "g_insurer_id" TEXT NOT NULL,
    "g_bank_branch_id" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "branch_code" TEXT,
    "i_bank_id" TEXT NOT NULL,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "is_deleted" BOOLEAN NOT NULL DEFAULT false,
    "created_by" TEXT,
    "updated_by" TEXT,
    "deleted_by" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    "deleted_at" TIMESTAMP(3),

    CONSTRAINT "insurer_bank_branch_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "insurer_financer" (
    "id" TEXT NOT NULL,
    "g_insurer_id" TEXT NOT NULL,
    "g_financer_id" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "is_deleted" BOOLEAN NOT NULL DEFAULT false,
    "created_by" TEXT,
    "updated_by" TEXT,
    "deleted_by" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    "deleted_at" TIMESTAMP(3),

    CONSTRAINT "insurer_financer_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "insurer_key_value_category" (
    "id" TEXT NOT NULL,
    "g_insurer_id" TEXT,
    "category_name" TEXT NOT NULL,
    "description" TEXT,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "is_deleted" BOOLEAN NOT NULL DEFAULT false,
    "created_by" TEXT,
    "updated_by" TEXT,
    "deleted_by" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    "deleted_at" TIMESTAMP(3),

    CONSTRAINT "insurer_key_value_category_pkey" PRIMARY KEY ("id")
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
CREATE TABLE "insurer_key_value_store" (
    "id" TEXT NOT NULL,
    "g_insurer_id" TEXT NOT NULL,
    "category_id" TEXT NOT NULL,
    "base_kvs_id" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "key_name" TEXT NOT NULL,
    "parent_key_id" TEXT,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "is_deleted" BOOLEAN NOT NULL DEFAULT false,
    "created_by" TEXT,
    "updated_by" TEXT,
    "deleted_by" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    "deleted_at" TIMESTAMP(3),

    CONSTRAINT "insurer_key_value_store_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "insurer_previous_insurer" (
    "id" TEXT NOT NULL,
    "g_insurer_id" TEXT NOT NULL,
    "g_prev_ins_id" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "prev_insurer_name" TEXT NOT NULL,
    "business_type" "BusinessType" NOT NULL,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "is_deleted" BOOLEAN NOT NULL DEFAULT false,
    "created_by" TEXT,
    "updated_by" TEXT,
    "deleted_by" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    "deleted_at" TIMESTAMP(3),

    CONSTRAINT "insurer_previous_insurer_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "insurer_addon" (
    "id" TEXT NOT NULL,
    "g_insurer_id" TEXT NOT NULL,
    "g_addon_id" TEXT NOT NULL,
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

    CONSTRAINT "insurer_addon_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "insurer_coverage" (
    "id" TEXT NOT NULL,
    "g_insurer_id" TEXT NOT NULL,
    "g_coverage_id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "g_coverage_type_id" TEXT NOT NULL,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "is_deleted" BOOLEAN NOT NULL DEFAULT false,
    "created_by" TEXT,
    "updated_by" TEXT,
    "deleted_by" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    "deleted_at" TIMESTAMP(3),

    CONSTRAINT "insurer_coverage_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "insurer_discount" (
    "id" TEXT NOT NULL,
    "g_insurer_id" TEXT NOT NULL,
    "g_discount_id" TEXT NOT NULL,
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

    CONSTRAINT "insurer_discount_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "insurer_addon_map" (
    "id" TEXT NOT NULL,
    "g_product_id" TEXT NOT NULL,
    "g_policy_type_id" TEXT NOT NULL,
    "i_addon_id" TEXT NOT NULL,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "is_deleted" BOOLEAN NOT NULL DEFAULT false,
    "created_by" TEXT,
    "updated_by" TEXT,
    "deleted_by" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    "deleted_at" TIMESTAMP(3),

    CONSTRAINT "insurer_addon_map_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "insurer_coverage_map" (
    "id" TEXT NOT NULL,
    "g_product_id" TEXT NOT NULL,
    "g_policy_type_id" TEXT NOT NULL,
    "i_coverage_id" TEXT NOT NULL,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "is_deleted" BOOLEAN NOT NULL DEFAULT false,
    "created_by" TEXT,
    "updated_by" TEXT,
    "deleted_by" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    "deleted_at" TIMESTAMP(3),

    CONSTRAINT "insurer_coverage_map_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "insurer_discount_map" (
    "id" TEXT NOT NULL,
    "g_product_id" TEXT NOT NULL,
    "g_policy_type_id" TEXT NOT NULL,
    "insurer_discount_id" TEXT NOT NULL,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "is_deleted" BOOLEAN NOT NULL DEFAULT false,
    "created_by" TEXT,
    "updated_by" TEXT,
    "deleted_by" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    "deleted_at" TIMESTAMP(3),

    CONSTRAINT "insurer_discount_map_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "insurer_body_type_is_active_idx" ON "insurer_body_type"("is_active");

-- CreateIndex
CREATE INDEX "insurer_body_type_is_deleted_idx" ON "insurer_body_type"("is_deleted");

-- CreateIndex
CREATE UNIQUE INDEX "insurer_body_type_g_insurer_id_m_body_type_id_is_deleted_key" ON "insurer_body_type"("g_insurer_id", "m_body_type_id", "is_deleted");

-- CreateIndex
CREATE UNIQUE INDEX "insurer_body_type_g_insurer_id_code_is_deleted_key" ON "insurer_body_type"("g_insurer_id", "code", "is_deleted");

-- CreateIndex
CREATE INDEX "insurer_body_style_g_insurer_id_idx" ON "insurer_body_style"("g_insurer_id");

-- CreateIndex
CREATE INDEX "insurer_body_style_i_body_type_id_idx" ON "insurer_body_style"("i_body_type_id");

-- CreateIndex
CREATE INDEX "insurer_body_style_m_body_style_id_idx" ON "insurer_body_style"("m_body_style_id");

-- CreateIndex
CREATE INDEX "insurer_body_style_is_active_idx" ON "insurer_body_style"("is_active");

-- CreateIndex
CREATE INDEX "insurer_body_style_is_deleted_idx" ON "insurer_body_style"("is_deleted");

-- CreateIndex
CREATE UNIQUE INDEX "insurer_body_style_g_insurer_id_m_body_style_id_is_deleted_key" ON "insurer_body_style"("g_insurer_id", "m_body_style_id", "is_deleted");

-- CreateIndex
CREATE UNIQUE INDEX "insurer_body_style_g_insurer_id_code_is_deleted_key" ON "insurer_body_style"("g_insurer_id", "code", "is_deleted");

-- CreateIndex
CREATE INDEX "insurer_make_g_insurer_id_idx" ON "insurer_make"("g_insurer_id");

-- CreateIndex
CREATE INDEX "insurer_make_m_make_id_idx" ON "insurer_make"("m_make_id");

-- CreateIndex
CREATE INDEX "insurer_make_is_active_idx" ON "insurer_make"("is_active");

-- CreateIndex
CREATE INDEX "insurer_make_is_deleted_idx" ON "insurer_make"("is_deleted");

-- CreateIndex
CREATE INDEX "insurer_make_name_idx" ON "insurer_make"("name");

-- CreateIndex
CREATE UNIQUE INDEX "insurer_make_g_insurer_id_m_make_id_is_deleted_key" ON "insurer_make"("g_insurer_id", "m_make_id", "is_deleted");

-- CreateIndex
CREATE UNIQUE INDEX "insurer_make_g_insurer_id_code_is_deleted_key" ON "insurer_make"("g_insurer_id", "code", "is_deleted");

-- CreateIndex
CREATE INDEX "insurer_model_g_insurer_id_idx" ON "insurer_model"("g_insurer_id");

-- CreateIndex
CREATE INDEX "insurer_model_i_make_id_idx" ON "insurer_model"("i_make_id");

-- CreateIndex
CREATE INDEX "insurer_model_m_model_id_idx" ON "insurer_model"("m_model_id");

-- CreateIndex
CREATE INDEX "insurer_model_is_active_idx" ON "insurer_model"("is_active");

-- CreateIndex
CREATE INDEX "insurer_model_is_deleted_idx" ON "insurer_model"("is_deleted");

-- CreateIndex
CREATE UNIQUE INDEX "insurer_model_g_insurer_id_m_model_id_is_deleted_key" ON "insurer_model"("g_insurer_id", "m_model_id", "is_deleted");

-- CreateIndex
CREATE UNIQUE INDEX "insurer_model_g_insurer_id_code_is_deleted_key" ON "insurer_model"("g_insurer_id", "code", "is_deleted");

-- CreateIndex
CREATE INDEX "insurer_variant_g_insurer_id_idx" ON "insurer_variant"("g_insurer_id");

-- CreateIndex
CREATE INDEX "insurer_variant_i_model_id_idx" ON "insurer_variant"("i_model_id");

-- CreateIndex
CREATE INDEX "insurer_variant_i_body_type_id_idx" ON "insurer_variant"("i_body_type_id");

-- CreateIndex
CREATE INDEX "insurer_variant_i_body_style_id_idx" ON "insurer_variant"("i_body_style_id");

-- CreateIndex
CREATE INDEX "insurer_variant_i_fuel_type_id_idx" ON "insurer_variant"("i_fuel_type_id");

-- CreateIndex
CREATE INDEX "insurer_variant_is_active_idx" ON "insurer_variant"("is_active");

-- CreateIndex
CREATE INDEX "insurer_variant_is_deleted_idx" ON "insurer_variant"("is_deleted");

-- CreateIndex
CREATE UNIQUE INDEX "insurer_variant_g_insurer_id_m_variant_id_is_deleted_key" ON "insurer_variant"("g_insurer_id", "m_variant_id", "is_deleted");

-- CreateIndex
CREATE UNIQUE INDEX "insurer_variant_g_insurer_id_code_is_deleted_key" ON "insurer_variant"("g_insurer_id", "code", "is_deleted");

-- CreateIndex
CREATE INDEX "insurer_country_g_insurer_id_idx" ON "insurer_country"("g_insurer_id");

-- CreateIndex
CREATE INDEX "insurer_country_g_country_id_idx" ON "insurer_country"("g_country_id");

-- CreateIndex
CREATE INDEX "insurer_country_is_active_idx" ON "insurer_country"("is_active");

-- CreateIndex
CREATE INDEX "insurer_country_is_deleted_idx" ON "insurer_country"("is_deleted");

-- CreateIndex
CREATE UNIQUE INDEX "insurer_country_g_insurer_id_g_country_id_is_deleted_key" ON "insurer_country"("g_insurer_id", "g_country_id", "is_deleted");

-- CreateIndex
CREATE UNIQUE INDEX "insurer_country_g_insurer_id_country_code_is_deleted_key" ON "insurer_country"("g_insurer_id", "country_code", "is_deleted");

-- CreateIndex
CREATE UNIQUE INDEX "insurer_country_g_insurer_id_code_is_deleted_key" ON "insurer_country"("g_insurer_id", "code", "is_deleted");

-- CreateIndex
CREATE INDEX "insurer_state_g_insurer_id_idx" ON "insurer_state"("g_insurer_id");

-- CreateIndex
CREATE INDEX "insurer_state_i_country_id_idx" ON "insurer_state"("i_country_id");

-- CreateIndex
CREATE INDEX "insurer_state_g_state_id_idx" ON "insurer_state"("g_state_id");

-- CreateIndex
CREATE INDEX "insurer_state_is_active_idx" ON "insurer_state"("is_active");

-- CreateIndex
CREATE INDEX "insurer_state_is_deleted_idx" ON "insurer_state"("is_deleted");

-- CreateIndex
CREATE UNIQUE INDEX "insurer_state_g_insurer_id_g_state_id_is_deleted_key" ON "insurer_state"("g_insurer_id", "g_state_id", "is_deleted");

-- CreateIndex
CREATE UNIQUE INDEX "insurer_state_g_insurer_id_code_is_deleted_key" ON "insurer_state"("g_insurer_id", "code", "is_deleted");

-- CreateIndex
CREATE UNIQUE INDEX "insurer_state_g_insurer_id_state_code_is_deleted_key" ON "insurer_state"("g_insurer_id", "state_code", "is_deleted");

-- CreateIndex
CREATE INDEX "insurer_district_g_insurer_id_idx" ON "insurer_district"("g_insurer_id");

-- CreateIndex
CREATE INDEX "insurer_district_i_state_id_idx" ON "insurer_district"("i_state_id");

-- CreateIndex
CREATE INDEX "insurer_district_g_district_id_idx" ON "insurer_district"("g_district_id");

-- CreateIndex
CREATE INDEX "insurer_district_is_active_idx" ON "insurer_district"("is_active");

-- CreateIndex
CREATE INDEX "insurer_district_is_deleted_idx" ON "insurer_district"("is_deleted");

-- CreateIndex
CREATE UNIQUE INDEX "insurer_district_g_insurer_id_g_district_id_is_deleted_key" ON "insurer_district"("g_insurer_id", "g_district_id", "is_deleted");

-- CreateIndex
CREATE UNIQUE INDEX "insurer_district_g_insurer_id_code_is_deleted_key" ON "insurer_district"("g_insurer_id", "code", "is_deleted");

-- CreateIndex
CREATE UNIQUE INDEX "insurer_district_g_insurer_id_i_state_id_name_is_deleted_key" ON "insurer_district"("g_insurer_id", "i_state_id", "name", "is_deleted");

-- CreateIndex
CREATE INDEX "insurer_city_g_insurer_id_idx" ON "insurer_city"("g_insurer_id");

-- CreateIndex
CREATE INDEX "insurer_city_i_district_id_idx" ON "insurer_city"("i_district_id");

-- CreateIndex
CREATE INDEX "insurer_city_is_active_idx" ON "insurer_city"("is_active");

-- CreateIndex
CREATE INDEX "insurer_city_is_deleted_idx" ON "insurer_city"("is_deleted");

-- CreateIndex
CREATE INDEX "insurer_city_g_city_id_idx" ON "insurer_city"("g_city_id");

-- CreateIndex
CREATE UNIQUE INDEX "insurer_city_g_insurer_id_g_city_id_is_deleted_key" ON "insurer_city"("g_insurer_id", "g_city_id", "is_deleted");

-- CreateIndex
CREATE UNIQUE INDEX "insurer_city_g_insurer_id_code_is_deleted_key" ON "insurer_city"("g_insurer_id", "code", "is_deleted");

-- CreateIndex
CREATE UNIQUE INDEX "insurer_city_g_insurer_id_i_district_id_name_is_deleted_key" ON "insurer_city"("g_insurer_id", "i_district_id", "name", "is_deleted");

-- CreateIndex
CREATE INDEX "insurer_pincode_g_insurer_id_idx" ON "insurer_pincode"("g_insurer_id");

-- CreateIndex
CREATE INDEX "insurer_pincode_g_pincode_id_idx" ON "insurer_pincode"("g_pincode_id");

-- CreateIndex
CREATE INDEX "insurer_pincode_i_city_id_idx" ON "insurer_pincode"("i_city_id");

-- CreateIndex
CREATE INDEX "insurer_pincode_pin_code_idx" ON "insurer_pincode"("pin_code");

-- CreateIndex
CREATE INDEX "insurer_pincode_is_active_idx" ON "insurer_pincode"("is_active");

-- CreateIndex
CREATE INDEX "insurer_pincode_is_deleted_idx" ON "insurer_pincode"("is_deleted");

-- CreateIndex
CREATE UNIQUE INDEX "insurer_pincode_g_insurer_id_g_pincode_id_is_deleted_key" ON "insurer_pincode"("g_insurer_id", "g_pincode_id", "is_deleted");

-- CreateIndex
CREATE UNIQUE INDEX "insurer_pincode_g_insurer_id_code_is_deleted_key" ON "insurer_pincode"("g_insurer_id", "code", "is_deleted");

-- CreateIndex
CREATE UNIQUE INDEX "insurer_pincode_g_insurer_id_pin_code_is_deleted_key" ON "insurer_pincode"("g_insurer_id", "pin_code", "is_deleted");

-- CreateIndex
CREATE INDEX "insurer_rto_g_insurer_id_idx" ON "insurer_rto"("g_insurer_id");

-- CreateIndex
CREATE INDEX "insurer_rto_m_rto_id_idx" ON "insurer_rto"("m_rto_id");

-- CreateIndex
CREATE INDEX "insurer_rto_i_city_id_idx" ON "insurer_rto"("i_city_id");

-- CreateIndex
CREATE INDEX "insurer_rto_i_rto_region_id_idx" ON "insurer_rto"("i_rto_region_id");

-- CreateIndex
CREATE INDEX "insurer_rto_i_rto_zone_id_idx" ON "insurer_rto"("i_rto_zone_id");

-- CreateIndex
CREATE INDEX "insurer_rto_is_active_idx" ON "insurer_rto"("is_active");

-- CreateIndex
CREATE INDEX "insurer_rto_is_deleted_idx" ON "insurer_rto"("is_deleted");

-- CreateIndex
CREATE UNIQUE INDEX "insurer_rto_g_insurer_id_m_rto_id_is_deleted_key" ON "insurer_rto"("g_insurer_id", "m_rto_id", "is_deleted");

-- CreateIndex
CREATE UNIQUE INDEX "insurer_rto_g_insurer_id_rto_code_is_deleted_key" ON "insurer_rto"("g_insurer_id", "rto_code", "is_deleted");

-- CreateIndex
CREATE UNIQUE INDEX "insurer_rto_g_insurer_id_code_is_deleted_key" ON "insurer_rto"("g_insurer_id", "code", "is_deleted");

-- CreateIndex
CREATE UNIQUE INDEX "insurer_rto_g_insurer_id_rto_name_is_deleted_key" ON "insurer_rto"("g_insurer_id", "rto_name", "is_deleted");

-- CreateIndex
CREATE INDEX "insurer_bank_g_insurer_id_idx" ON "insurer_bank"("g_insurer_id");

-- CreateIndex
CREATE INDEX "insurer_bank_g_bank_id_idx" ON "insurer_bank"("g_bank_id");

-- CreateIndex
CREATE INDEX "insurer_bank_is_active_idx" ON "insurer_bank"("is_active");

-- CreateIndex
CREATE INDEX "insurer_bank_is_deleted_idx" ON "insurer_bank"("is_deleted");

-- CreateIndex
CREATE UNIQUE INDEX "insurer_bank_g_insurer_id_g_bank_id_is_deleted_key" ON "insurer_bank"("g_insurer_id", "g_bank_id", "is_deleted");

-- CreateIndex
CREATE UNIQUE INDEX "insurer_bank_g_insurer_id_code_is_deleted_key" ON "insurer_bank"("g_insurer_id", "code", "is_deleted");

-- CreateIndex
CREATE UNIQUE INDEX "insurer_bank_g_insurer_id_name_is_deleted_key" ON "insurer_bank"("g_insurer_id", "name", "is_deleted");

-- CreateIndex
CREATE INDEX "insurer_bank_branch_g_insurer_id_idx" ON "insurer_bank_branch"("g_insurer_id");

-- CreateIndex
CREATE INDEX "insurer_bank_branch_g_bank_branch_id_idx" ON "insurer_bank_branch"("g_bank_branch_id");

-- CreateIndex
CREATE INDEX "insurer_bank_branch_i_bank_id_idx" ON "insurer_bank_branch"("i_bank_id");

-- CreateIndex
CREATE INDEX "insurer_bank_branch_is_active_idx" ON "insurer_bank_branch"("is_active");

-- CreateIndex
CREATE INDEX "insurer_bank_branch_is_deleted_idx" ON "insurer_bank_branch"("is_deleted");

-- CreateIndex
CREATE UNIQUE INDEX "insurer_bank_branch_g_insurer_id_g_bank_branch_id_is_delete_key" ON "insurer_bank_branch"("g_insurer_id", "g_bank_branch_id", "is_deleted");

-- CreateIndex
CREATE UNIQUE INDEX "insurer_bank_branch_g_insurer_id_code_is_deleted_key" ON "insurer_bank_branch"("g_insurer_id", "code", "is_deleted");

-- CreateIndex
CREATE UNIQUE INDEX "insurer_bank_branch_g_insurer_id_name_is_deleted_key" ON "insurer_bank_branch"("g_insurer_id", "name", "is_deleted");

-- CreateIndex
CREATE UNIQUE INDEX "insurer_bank_branch_g_insurer_id_branch_code_is_deleted_key" ON "insurer_bank_branch"("g_insurer_id", "branch_code", "is_deleted");

-- CreateIndex
CREATE INDEX "insurer_financer_g_insurer_id_idx" ON "insurer_financer"("g_insurer_id");

-- CreateIndex
CREATE INDEX "insurer_financer_g_financer_id_idx" ON "insurer_financer"("g_financer_id");

-- CreateIndex
CREATE INDEX "insurer_financer_is_active_idx" ON "insurer_financer"("is_active");

-- CreateIndex
CREATE INDEX "insurer_financer_is_deleted_idx" ON "insurer_financer"("is_deleted");

-- CreateIndex
CREATE UNIQUE INDEX "insurer_financer_g_insurer_id_g_financer_id_is_deleted_key" ON "insurer_financer"("g_insurer_id", "g_financer_id", "is_deleted");

-- CreateIndex
CREATE UNIQUE INDEX "insurer_financer_g_insurer_id_code_is_deleted_key" ON "insurer_financer"("g_insurer_id", "code", "is_deleted");

-- CreateIndex
CREATE UNIQUE INDEX "insurer_financer_g_insurer_id_name_is_deleted_key" ON "insurer_financer"("g_insurer_id", "name", "is_deleted");

-- CreateIndex
CREATE INDEX "insurer_key_value_category_g_insurer_id_idx" ON "insurer_key_value_category"("g_insurer_id");

-- CreateIndex
CREATE INDEX "insurer_key_value_category_is_active_idx" ON "insurer_key_value_category"("is_active");

-- CreateIndex
CREATE INDEX "insurer_key_value_category_is_deleted_idx" ON "insurer_key_value_category"("is_deleted");

-- CreateIndex
CREATE UNIQUE INDEX "insurer_key_value_category_g_insurer_id_category_name_is_de_key" ON "insurer_key_value_category"("g_insurer_id", "category_name", "is_deleted");

-- CreateIndex
CREATE INDEX "motor_category_relation_is_active_idx" ON "motor_category_relation"("is_active");

-- CreateIndex
CREATE INDEX "motor_category_relation_is_deleted_idx" ON "motor_category_relation"("is_deleted");

-- CreateIndex
CREATE UNIQUE INDEX "motor_category_relation_child_category_id_parent_category_i_key" ON "motor_category_relation"("child_category_id", "parent_category_id", "is_deleted");

-- CreateIndex
CREATE INDEX "insurer_key_value_store_g_insurer_id_idx" ON "insurer_key_value_store"("g_insurer_id");

-- CreateIndex
CREATE INDEX "insurer_key_value_store_category_id_idx" ON "insurer_key_value_store"("category_id");

-- CreateIndex
CREATE INDEX "insurer_key_value_store_base_kvs_id_idx" ON "insurer_key_value_store"("base_kvs_id");

-- CreateIndex
CREATE INDEX "insurer_key_value_store_parent_key_id_idx" ON "insurer_key_value_store"("parent_key_id");

-- CreateIndex
CREATE INDEX "insurer_key_value_store_is_active_idx" ON "insurer_key_value_store"("is_active");

-- CreateIndex
CREATE INDEX "insurer_key_value_store_is_deleted_idx" ON "insurer_key_value_store"("is_deleted");

-- CreateIndex
CREATE UNIQUE INDEX "insurer_key_value_store_g_insurer_id_category_id_code_is_de_key" ON "insurer_key_value_store"("g_insurer_id", "category_id", "code", "is_deleted");

-- CreateIndex
CREATE UNIQUE INDEX "insurer_key_value_store_g_insurer_id_category_id_key_name_i_key" ON "insurer_key_value_store"("g_insurer_id", "category_id", "key_name", "is_deleted");

-- CreateIndex
CREATE UNIQUE INDEX "insurer_key_value_store_g_insurer_id_base_kvs_id_is_deleted_key" ON "insurer_key_value_store"("g_insurer_id", "base_kvs_id", "is_deleted");

-- CreateIndex
CREATE INDEX "insurer_previous_insurer_g_insurer_id_idx" ON "insurer_previous_insurer"("g_insurer_id");

-- CreateIndex
CREATE INDEX "insurer_previous_insurer_g_prev_ins_id_idx" ON "insurer_previous_insurer"("g_prev_ins_id");

-- CreateIndex
CREATE INDEX "insurer_previous_insurer_business_type_idx" ON "insurer_previous_insurer"("business_type");

-- CreateIndex
CREATE INDEX "insurer_previous_insurer_is_active_idx" ON "insurer_previous_insurer"("is_active");

-- CreateIndex
CREATE INDEX "insurer_previous_insurer_is_deleted_idx" ON "insurer_previous_insurer"("is_deleted");

-- CreateIndex
CREATE UNIQUE INDEX "insurer_previous_insurer_g_insurer_id_g_prev_ins_id_is_dele_key" ON "insurer_previous_insurer"("g_insurer_id", "g_prev_ins_id", "is_deleted");

-- CreateIndex
CREATE UNIQUE INDEX "insurer_previous_insurer_g_insurer_id_code_is_deleted_key" ON "insurer_previous_insurer"("g_insurer_id", "code", "is_deleted");

-- CreateIndex
CREATE UNIQUE INDEX "insurer_previous_insurer_g_insurer_id_prev_insurer_name_bus_key" ON "insurer_previous_insurer"("g_insurer_id", "prev_insurer_name", "business_type", "is_deleted");

-- CreateIndex
CREATE INDEX "insurer_addon_g_insurer_id_idx" ON "insurer_addon"("g_insurer_id");

-- CreateIndex
CREATE INDEX "insurer_addon_g_addon_id_idx" ON "insurer_addon"("g_addon_id");

-- CreateIndex
CREATE INDEX "insurer_addon_code_idx" ON "insurer_addon"("code");

-- CreateIndex
CREATE INDEX "insurer_addon_name_idx" ON "insurer_addon"("name");

-- CreateIndex
CREATE INDEX "insurer_addon_is_active_idx" ON "insurer_addon"("is_active");

-- CreateIndex
CREATE INDEX "insurer_addon_is_deleted_idx" ON "insurer_addon"("is_deleted");

-- CreateIndex
CREATE UNIQUE INDEX "insurer_addon_g_insurer_id_g_addon_id_is_deleted_key" ON "insurer_addon"("g_insurer_id", "g_addon_id", "is_deleted");

-- CreateIndex
CREATE UNIQUE INDEX "insurer_addon_g_insurer_id_code_is_deleted_key" ON "insurer_addon"("g_insurer_id", "code", "is_deleted");

-- CreateIndex
CREATE UNIQUE INDEX "insurer_addon_g_insurer_id_name_is_deleted_key" ON "insurer_addon"("g_insurer_id", "name", "is_deleted");

-- CreateIndex
CREATE INDEX "insurer_coverage_g_insurer_id_idx" ON "insurer_coverage"("g_insurer_id");

-- CreateIndex
CREATE INDEX "insurer_coverage_g_coverage_id_idx" ON "insurer_coverage"("g_coverage_id");

-- CreateIndex
CREATE INDEX "insurer_coverage_g_coverage_type_id_idx" ON "insurer_coverage"("g_coverage_type_id");

-- CreateIndex
CREATE INDEX "insurer_coverage_code_idx" ON "insurer_coverage"("code");

-- CreateIndex
CREATE INDEX "insurer_coverage_name_idx" ON "insurer_coverage"("name");

-- CreateIndex
CREATE INDEX "insurer_coverage_is_active_idx" ON "insurer_coverage"("is_active");

-- CreateIndex
CREATE INDEX "insurer_coverage_is_deleted_idx" ON "insurer_coverage"("is_deleted");

-- CreateIndex
CREATE UNIQUE INDEX "insurer_coverage_g_insurer_id_g_coverage_id_is_deleted_key" ON "insurer_coverage"("g_insurer_id", "g_coverage_id", "is_deleted");

-- CreateIndex
CREATE UNIQUE INDEX "insurer_coverage_g_insurer_id_code_is_deleted_key" ON "insurer_coverage"("g_insurer_id", "code", "is_deleted");

-- CreateIndex
CREATE UNIQUE INDEX "insurer_coverage_g_insurer_id_name_g_coverage_type_id_is_de_key" ON "insurer_coverage"("g_insurer_id", "name", "g_coverage_type_id", "is_deleted");

-- CreateIndex
CREATE INDEX "insurer_discount_g_insurer_id_idx" ON "insurer_discount"("g_insurer_id");

-- CreateIndex
CREATE INDEX "insurer_discount_g_discount_id_idx" ON "insurer_discount"("g_discount_id");

-- CreateIndex
CREATE INDEX "insurer_discount_code_idx" ON "insurer_discount"("code");

-- CreateIndex
CREATE INDEX "insurer_discount_name_idx" ON "insurer_discount"("name");

-- CreateIndex
CREATE INDEX "insurer_discount_is_active_idx" ON "insurer_discount"("is_active");

-- CreateIndex
CREATE INDEX "insurer_discount_is_deleted_idx" ON "insurer_discount"("is_deleted");

-- CreateIndex
CREATE UNIQUE INDEX "insurer_discount_g_insurer_id_g_discount_id_is_deleted_key" ON "insurer_discount"("g_insurer_id", "g_discount_id", "is_deleted");

-- CreateIndex
CREATE UNIQUE INDEX "insurer_discount_g_insurer_id_code_is_deleted_key" ON "insurer_discount"("g_insurer_id", "code", "is_deleted");

-- CreateIndex
CREATE UNIQUE INDEX "insurer_discount_g_insurer_id_name_is_deleted_key" ON "insurer_discount"("g_insurer_id", "name", "is_deleted");

-- CreateIndex
CREATE INDEX "insurer_addon_map_g_product_id_idx" ON "insurer_addon_map"("g_product_id");

-- CreateIndex
CREATE INDEX "insurer_addon_map_g_policy_type_id_idx" ON "insurer_addon_map"("g_policy_type_id");

-- CreateIndex
CREATE INDEX "insurer_addon_map_i_addon_id_idx" ON "insurer_addon_map"("i_addon_id");

-- CreateIndex
CREATE INDEX "insurer_addon_map_is_active_idx" ON "insurer_addon_map"("is_active");

-- CreateIndex
CREATE INDEX "insurer_addon_map_is_deleted_idx" ON "insurer_addon_map"("is_deleted");

-- CreateIndex
CREATE UNIQUE INDEX "insurer_addon_map_g_product_id_g_policy_type_id_i_addon_id__key" ON "insurer_addon_map"("g_product_id", "g_policy_type_id", "i_addon_id", "is_deleted");

-- CreateIndex
CREATE INDEX "insurer_coverage_map_g_product_id_idx" ON "insurer_coverage_map"("g_product_id");

-- CreateIndex
CREATE INDEX "insurer_coverage_map_g_policy_type_id_idx" ON "insurer_coverage_map"("g_policy_type_id");

-- CreateIndex
CREATE INDEX "insurer_coverage_map_i_coverage_id_idx" ON "insurer_coverage_map"("i_coverage_id");

-- CreateIndex
CREATE INDEX "insurer_coverage_map_is_active_idx" ON "insurer_coverage_map"("is_active");

-- CreateIndex
CREATE INDEX "insurer_coverage_map_is_deleted_idx" ON "insurer_coverage_map"("is_deleted");

-- CreateIndex
CREATE UNIQUE INDEX "insurer_coverage_map_g_product_id_g_policy_type_id_i_covera_key" ON "insurer_coverage_map"("g_product_id", "g_policy_type_id", "i_coverage_id", "is_deleted");

-- CreateIndex
CREATE INDEX "insurer_discount_map_g_product_id_idx" ON "insurer_discount_map"("g_product_id");

-- CreateIndex
CREATE INDEX "insurer_discount_map_g_policy_type_id_idx" ON "insurer_discount_map"("g_policy_type_id");

-- CreateIndex
CREATE INDEX "insurer_discount_map_insurer_discount_id_idx" ON "insurer_discount_map"("insurer_discount_id");

-- CreateIndex
CREATE INDEX "insurer_discount_map_is_active_idx" ON "insurer_discount_map"("is_active");

-- CreateIndex
CREATE INDEX "insurer_discount_map_is_deleted_idx" ON "insurer_discount_map"("is_deleted");

-- CreateIndex
CREATE UNIQUE INDEX "insurer_discount_map_g_product_id_g_policy_type_id_insurer__key" ON "insurer_discount_map"("g_product_id", "g_policy_type_id", "insurer_discount_id", "is_deleted");

-- AddForeignKey
ALTER TABLE "insurer_body_style" ADD CONSTRAINT "insurer_body_style_i_body_type_id_fkey" FOREIGN KEY ("i_body_type_id") REFERENCES "insurer_body_type"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "insurer_model" ADD CONSTRAINT "insurer_model_i_make_id_fkey" FOREIGN KEY ("i_make_id") REFERENCES "insurer_make"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "insurer_variant" ADD CONSTRAINT "insurer_variant_i_model_id_fkey" FOREIGN KEY ("i_model_id") REFERENCES "insurer_model"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "insurer_variant" ADD CONSTRAINT "insurer_variant_i_body_type_id_fkey" FOREIGN KEY ("i_body_type_id") REFERENCES "insurer_body_type"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "insurer_variant" ADD CONSTRAINT "insurer_variant_i_body_style_id_fkey" FOREIGN KEY ("i_body_style_id") REFERENCES "insurer_body_style"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "insurer_variant" ADD CONSTRAINT "insurer_variant_i_fuel_type_id_fkey" FOREIGN KEY ("i_fuel_type_id") REFERENCES "insurer_key_value_store"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "insurer_state" ADD CONSTRAINT "insurer_state_i_country_id_fkey" FOREIGN KEY ("i_country_id") REFERENCES "insurer_country"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "insurer_district" ADD CONSTRAINT "insurer_district_i_state_id_fkey" FOREIGN KEY ("i_state_id") REFERENCES "insurer_state"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "insurer_city" ADD CONSTRAINT "insurer_city_i_district_id_fkey" FOREIGN KEY ("i_district_id") REFERENCES "insurer_district"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "insurer_pincode" ADD CONSTRAINT "insurer_pincode_i_city_id_fkey" FOREIGN KEY ("i_city_id") REFERENCES "insurer_city"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "insurer_rto" ADD CONSTRAINT "insurer_rto_i_city_id_fkey" FOREIGN KEY ("i_city_id") REFERENCES "insurer_city"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "insurer_rto" ADD CONSTRAINT "insurer_rto_i_rto_region_id_fkey" FOREIGN KEY ("i_rto_region_id") REFERENCES "insurer_key_value_store"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "insurer_rto" ADD CONSTRAINT "insurer_rto_i_rto_zone_id_fkey" FOREIGN KEY ("i_rto_zone_id") REFERENCES "insurer_key_value_store"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "insurer_bank_branch" ADD CONSTRAINT "insurer_bank_branch_i_bank_id_fkey" FOREIGN KEY ("i_bank_id") REFERENCES "insurer_bank"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "motor_category_relation" ADD CONSTRAINT "motor_category_relation_child_category_id_fkey" FOREIGN KEY ("child_category_id") REFERENCES "insurer_key_value_category"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "motor_category_relation" ADD CONSTRAINT "motor_category_relation_parent_category_id_fkey" FOREIGN KEY ("parent_category_id") REFERENCES "insurer_key_value_category"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "insurer_key_value_store" ADD CONSTRAINT "insurer_key_value_store_category_id_fkey" FOREIGN KEY ("category_id") REFERENCES "insurer_key_value_category"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "insurer_key_value_store" ADD CONSTRAINT "insurer_key_value_store_parent_key_id_fkey" FOREIGN KEY ("parent_key_id") REFERENCES "insurer_key_value_store"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "insurer_addon_map" ADD CONSTRAINT "insurer_addon_map_i_addon_id_fkey" FOREIGN KEY ("i_addon_id") REFERENCES "insurer_addon"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "insurer_coverage_map" ADD CONSTRAINT "insurer_coverage_map_i_coverage_id_fkey" FOREIGN KEY ("i_coverage_id") REFERENCES "insurer_coverage"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "insurer_discount_map" ADD CONSTRAINT "insurer_discount_map_insurer_discount_id_fkey" FOREIGN KEY ("insurer_discount_id") REFERENCES "insurer_discount"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
