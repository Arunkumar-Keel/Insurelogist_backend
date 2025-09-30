-- CreateTable
CREATE TABLE "public"."insurer_body_type" (
    "id" TEXT NOT NULL,
    "ipl_insurer_id" TEXT NOT NULL,
    "ipl_body_type_id" TEXT,
    "insurer_body_type_id" TEXT,
    "name" TEXT NOT NULL,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "deleted" BOOLEAN NOT NULL DEFAULT false,
    "created_by" TEXT,
    "updated_by" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "insurer_body_type_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."insurer_body_style" (
    "id" TEXT NOT NULL,
    "ipl_insurer_id" TEXT NOT NULL,
    "ipl_body_style_id" TEXT,
    "insurer_body_style_id" TEXT,
    "name" TEXT NOT NULL,
    "insurer_body_type_id" TEXT NOT NULL,
    "body_type_id" TEXT NOT NULL,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "deleted" BOOLEAN NOT NULL DEFAULT false,
    "created_by" TEXT,
    "updated_by" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "insurer_body_style_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."insurer_make" (
    "id" TEXT NOT NULL,
    "ipl_insurer_id" TEXT NOT NULL,
    "ipl_make_id" TEXT NOT NULL,
    "insurer_make_id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "deleted" BOOLEAN NOT NULL DEFAULT false,
    "created_by" TEXT,
    "updated_by" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "insurer_make_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."insurer_model" (
    "id" TEXT NOT NULL,
    "ipl_insurer_id" TEXT NOT NULL,
    "ipl_model_id" TEXT NOT NULL,
    "insurer_model_id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "insurer_make_id" TEXT NOT NULL,
    "make_id" TEXT NOT NULL,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "deleted" BOOLEAN NOT NULL DEFAULT false,
    "created_by" TEXT,
    "updated_by" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "insurer_model_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."insurer_mmv" (
    "id" TEXT NOT NULL,
    "ipl_insurer_id" TEXT NOT NULL,
    "ipl_mmv_id" TEXT NOT NULL,
    "insurer_make_id" TEXT NOT NULL,
    "make_id" TEXT NOT NULL,
    "insurer_model_id" TEXT NOT NULL,
    "model_id" TEXT NOT NULL,
    "variant_name" TEXT NOT NULL,
    "insurer_mmv_id" TEXT NOT NULL,
    "insurer_fuel_type_id" TEXT NOT NULL,
    "fuel_type_id" TEXT NOT NULL,
    "insurer_body_type_id" TEXT NOT NULL,
    "body_type_id" TEXT NOT NULL,
    "insurer_body_style_id" TEXT NOT NULL,
    "body_style_id" TEXT NOT NULL,
    "engine_capacity" INTEGER NOT NULL,
    "seat_capacity" INTEGER NOT NULL,
    "carrying_capacity" INTEGER NOT NULL,
    "wheels" INTEGER NOT NULL,
    "launch_year" INTEGER,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "deleted" BOOLEAN NOT NULL DEFAULT false,
    "created_by" TEXT,
    "updated_by" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "insurer_mmv_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."insurer_country" (
    "id" TEXT NOT NULL,
    "ipl_insurer_id" TEXT NOT NULL,
    "ipl_country_id" TEXT NOT NULL,
    "insurer_country_id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "deleted" BOOLEAN NOT NULL DEFAULT false,
    "created_by" TEXT,
    "updated_by" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "insurer_country_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."insurer_state" (
    "id" TEXT NOT NULL,
    "ipl_insurer_id" TEXT NOT NULL,
    "ipl_state_id" TEXT NOT NULL,
    "insurer_country_id" TEXT NOT NULL,
    "country_id" TEXT NOT NULL,
    "insurer_state_id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "deleted" BOOLEAN NOT NULL DEFAULT false,
    "created_by" TEXT,
    "updated_by" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "insurer_state_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."insurer_district" (
    "id" TEXT NOT NULL,
    "ipl_insurer_id" TEXT NOT NULL,
    "ipl_district_id" TEXT NOT NULL,
    "insurer_state_id" TEXT NOT NULL,
    "state_id" TEXT NOT NULL,
    "insurer_district_id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "deleted" BOOLEAN NOT NULL DEFAULT false,
    "created_by" TEXT,
    "updated_by" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "insurer_district_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."insurer_city" (
    "id" TEXT NOT NULL,
    "ipl_insurer_id" TEXT NOT NULL,
    "ipl_city_id" TEXT NOT NULL,
    "insurer_district_id" TEXT NOT NULL,
    "district_id" TEXT NOT NULL,
    "insurer_city_id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "deleted" BOOLEAN NOT NULL DEFAULT false,
    "created_by" TEXT,
    "updated_by" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "insurer_city_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."insurer_pincode" (
    "id" TEXT NOT NULL,
    "ipl_insurer_id" TEXT NOT NULL,
    "ipl_pincode_id" TEXT NOT NULL,
    "insurer_city_id" TEXT NOT NULL,
    "city_id" TEXT NOT NULL,
    "insurer_district_id" TEXT NOT NULL,
    "district_id" TEXT NOT NULL,
    "insurer_state_id" TEXT NOT NULL,
    "state_id" TEXT NOT NULL,
    "insurer_country_id" TEXT NOT NULL,
    "country_id" TEXT NOT NULL,
    "pin_code" TEXT NOT NULL,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "deleted" BOOLEAN NOT NULL DEFAULT false,
    "created_by" TEXT,
    "updated_by" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "insurer_pincode_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."insurer_rto" (
    "id" TEXT NOT NULL,
    "ipl_insurer_id" TEXT NOT NULL,
    "iplRtoId" TEXT,
    "insurerRtoId" TEXT NOT NULL,
    "rtoCode" TEXT NOT NULL,
    "rtoName" TEXT NOT NULL,
    "insurer_rto_region_id" TEXT NOT NULL,
    "rto_region_id" TEXT NOT NULL,
    "insurer_rto_zone_id" TEXT NOT NULL,
    "rto_zone_id" TEXT NOT NULL,
    "insurer_city_id" TEXT NOT NULL,
    "city_id" TEXT NOT NULL,
    "insurer_district_id" TEXT NOT NULL,
    "district_id" TEXT NOT NULL,
    "insurer_state_id" TEXT NOT NULL,
    "state_id" TEXT NOT NULL,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "deleted" BOOLEAN NOT NULL DEFAULT false,
    "created_by" TEXT,
    "updated_by" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "insurer_rto_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."insurer_bank" (
    "id" TEXT NOT NULL,
    "ipl_insurer_id" TEXT NOT NULL,
    "ipl_bank_id" TEXT,
    "insurer_bank_id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "deleted" BOOLEAN NOT NULL DEFAULT false,
    "createdBy" TEXT,
    "updatedBy" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "insurer_bank_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."insurer_bank_branch" (
    "id" TEXT NOT NULL,
    "ipl_insurer_id" TEXT NOT NULL,
    "ipl_bank_branch_id" TEXT,
    "insurer_branch_id" TEXT NOT NULL,
    "insurer_bank_id" TEXT NOT NULL,
    "bank_id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "code" TEXT,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "deleted" BOOLEAN NOT NULL DEFAULT false,
    "createdBy" TEXT,
    "updatedBy" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "insurer_bank_branch_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."insurer_financer" (
    "id" TEXT NOT NULL,
    "ipl_insurer_id" TEXT NOT NULL,
    "ipl_financer_id" TEXT,
    "insurer_financer_id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "deleted" BOOLEAN NOT NULL DEFAULT false,
    "createdBy" TEXT,
    "updatedBy" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "insurer_financer_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."insurer_key_value_category" (
    "id" TEXT NOT NULL,
    "ipl_insurer_id" TEXT,
    "category_name" TEXT NOT NULL,
    "ipl_id_format" TEXT,
    "description" TEXT,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "deleted" BOOLEAN NOT NULL DEFAULT false,
    "created_by" TEXT,
    "updated_by" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "insurer_key_value_category_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."insurer_key_value_store" (
    "id" TEXT NOT NULL,
    "ipl_insurer_id" TEXT NOT NULL,
    "category_id" TEXT NOT NULL,
    "ipl_id" TEXT NOT NULL,
    "key_name" TEXT NOT NULL,
    "insurer_value_id" TEXT NOT NULL,
    "parent_key_id" TEXT,
    "sort_order" INTEGER NOT NULL DEFAULT 0,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "deleted" BOOLEAN NOT NULL DEFAULT false,
    "created_by" TEXT,
    "updated_by" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "insurer_key_value_store_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."insurer_previous_insurer" (
    "id" TEXT NOT NULL,
    "ipl_insurer_id" TEXT NOT NULL,
    "ipl_prev_ins_id" TEXT NOT NULL,
    "prev_insurer_name" TEXT NOT NULL,
    "prev_ins_Id" TEXT NOT NULL,
    "ipl_business_type_id" TEXT NOT NULL,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "deleted" BOOLEAN NOT NULL DEFAULT false,
    "created_by" TEXT,
    "updated_by" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "insurer_previous_insurer_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."insurer_addon" (
    "id" TEXT NOT NULL,
    "ipl_insurer_id" TEXT NOT NULL,
    "ipl_addon_id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "ins_addon_id" TEXT NOT NULL,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "deleted" BOOLEAN NOT NULL DEFAULT false,
    "created_by" TEXT,
    "updated_by" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "insurer_addon_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "insurer_body_type_ipl_insurer_id_name_key" ON "public"."insurer_body_type"("ipl_insurer_id", "name");

-- CreateIndex
CREATE UNIQUE INDEX "insurer_body_style_body_type_id_name_key" ON "public"."insurer_body_style"("body_type_id", "name");

-- CreateIndex
CREATE UNIQUE INDEX "insurer_make_ipl_insurer_id_name_key" ON "public"."insurer_make"("ipl_insurer_id", "name");

-- CreateIndex
CREATE UNIQUE INDEX "insurer_model_make_id_insurer_model_id_key" ON "public"."insurer_model"("make_id", "insurer_model_id");

-- CreateIndex
CREATE INDEX "idx_mmv_per_insurer_make_model" ON "public"."insurer_mmv"("ipl_insurer_id", "make_id", "model_id", "active", "deleted");

-- CreateIndex
CREATE INDEX "insurer_mmv_ipl_insurer_id_insurer_mmv_id_idx" ON "public"."insurer_mmv"("ipl_insurer_id", "insurer_mmv_id");

-- CreateIndex
CREATE INDEX "insurer_mmv_make_id_model_id_active_deleted_idx" ON "public"."insurer_mmv"("make_id", "model_id", "active", "deleted");

-- CreateIndex
CREATE INDEX "insurer_mmv_fuel_type_id_body_type_id_idx" ON "public"."insurer_mmv"("fuel_type_id", "body_type_id");

-- CreateIndex
CREATE UNIQUE INDEX "insurer_mmv_ipl_insurer_id_insurer_mmv_id_key" ON "public"."insurer_mmv"("ipl_insurer_id", "insurer_mmv_id");

-- CreateIndex
CREATE UNIQUE INDEX "insurer_country_name_key" ON "public"."insurer_country"("name");

-- CreateIndex
CREATE UNIQUE INDEX "insurer_country_code_key" ON "public"."insurer_country"("code");

-- CreateIndex
CREATE INDEX "insurer_state_insurer_country_id_ipl_insurer_id_idx" ON "public"."insurer_state"("insurer_country_id", "ipl_insurer_id");

-- CreateIndex
CREATE UNIQUE INDEX "insurer_state_insurer_country_id_name_key" ON "public"."insurer_state"("insurer_country_id", "name");

-- CreateIndex
CREATE UNIQUE INDEX "insurer_state_insurer_country_id_code_key" ON "public"."insurer_state"("insurer_country_id", "code");

-- CreateIndex
CREATE INDEX "insurer_district_insurer_state_id_ipl_insurer_id_idx" ON "public"."insurer_district"("insurer_state_id", "ipl_insurer_id");

-- CreateIndex
CREATE UNIQUE INDEX "insurer_district_insurer_state_id_name_key" ON "public"."insurer_district"("insurer_state_id", "name");

-- CreateIndex
CREATE INDEX "insurer_city_insurer_district_id_idx" ON "public"."insurer_city"("insurer_district_id");

-- CreateIndex
CREATE UNIQUE INDEX "insurer_city_insurer_district_id_name_key" ON "public"."insurer_city"("insurer_district_id", "name");

-- CreateIndex
CREATE INDEX "insurer_pincode_insurer_district_id_pin_code_idx" ON "public"."insurer_pincode"("insurer_district_id", "pin_code");

-- CreateIndex
CREATE INDEX "insurer_pincode_insurer_state_id_pin_code_idx" ON "public"."insurer_pincode"("insurer_state_id", "pin_code");

-- CreateIndex
CREATE UNIQUE INDEX "insurer_pincode_pin_code_city_id_key" ON "public"."insurer_pincode"("pin_code", "city_id");

-- CreateIndex
CREATE UNIQUE INDEX "insurer_rto_ipl_insurer_id_iplRtoId_key" ON "public"."insurer_rto"("ipl_insurer_id", "iplRtoId");

-- CreateIndex
CREATE UNIQUE INDEX "insurer_bank_ipl_insurer_id_insurer_bank_id_key" ON "public"."insurer_bank"("ipl_insurer_id", "insurer_bank_id");

-- CreateIndex
CREATE UNIQUE INDEX "insurer_bank_branch_ipl_insurer_id_insurer_branch_id_key" ON "public"."insurer_bank_branch"("ipl_insurer_id", "insurer_branch_id");

-- CreateIndex
CREATE UNIQUE INDEX "insurer_financer_ipl_insurer_id_insurer_financer_id_key" ON "public"."insurer_financer"("ipl_insurer_id", "insurer_financer_id");

-- CreateIndex
CREATE UNIQUE INDEX "insurer_key_value_category_category_name_key" ON "public"."insurer_key_value_category"("category_name");

-- CreateIndex
CREATE INDEX "idx_ikvc_is_active_deleted" ON "public"."insurer_key_value_category"("active", "deleted");

-- CreateIndex
CREATE INDEX "idx_insurer_category_active" ON "public"."insurer_key_value_store"("ipl_insurer_id", "category_id", "active", "deleted");

-- CreateIndex
CREATE INDEX "idx_insurer_value_lookup" ON "public"."insurer_key_value_store"("ipl_insurer_id", "insurer_value_id");

-- CreateIndex
CREATE INDEX "idx_insurer_kvs_hierarchy" ON "public"."insurer_key_value_store"("category_id", "parent_key_id", "sort_order");

-- CreateIndex
CREATE INDEX "idx_insurer_category_order" ON "public"."insurer_key_value_store"("category_id", "sort_order");

-- CreateIndex
CREATE UNIQUE INDEX "insurer_key_value_store_category_id_key_name_key" ON "public"."insurer_key_value_store"("category_id", "key_name");

-- CreateIndex
CREATE INDEX "insurer_previous_insurer_ipl_insurer_id_idx" ON "public"."insurer_previous_insurer"("ipl_insurer_id");

-- CreateIndex
CREATE INDEX "insurer_previous_insurer_ipl_prev_ins_id_idx" ON "public"."insurer_previous_insurer"("ipl_prev_ins_id");

-- CreateIndex
CREATE INDEX "insurer_previous_insurer_ipl_business_type_id_idx" ON "public"."insurer_previous_insurer"("ipl_business_type_id");

-- CreateIndex
CREATE INDEX "insurer_previous_insurer_active_deleted_idx" ON "public"."insurer_previous_insurer"("active", "deleted");

-- CreateIndex
CREATE INDEX "insurer_addon_ipl_insurer_id_idx" ON "public"."insurer_addon"("ipl_insurer_id");

-- CreateIndex
CREATE INDEX "insurer_addon_ipl_addon_id_idx" ON "public"."insurer_addon"("ipl_addon_id");

-- CreateIndex
CREATE INDEX "insurer_addon_ins_addon_id_idx" ON "public"."insurer_addon"("ins_addon_id");

-- CreateIndex
CREATE INDEX "insurer_addon_active_deleted_idx" ON "public"."insurer_addon"("active", "deleted");

-- AddForeignKey
ALTER TABLE "public"."insurer_body_style" ADD CONSTRAINT "insurer_body_style_body_type_id_fkey" FOREIGN KEY ("body_type_id") REFERENCES "public"."insurer_body_type"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."insurer_model" ADD CONSTRAINT "insurer_model_make_id_fkey" FOREIGN KEY ("make_id") REFERENCES "public"."insurer_make"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."insurer_mmv" ADD CONSTRAINT "insurer_mmv_make_id_fkey" FOREIGN KEY ("make_id") REFERENCES "public"."insurer_make"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."insurer_mmv" ADD CONSTRAINT "insurer_mmv_model_id_fkey" FOREIGN KEY ("model_id") REFERENCES "public"."insurer_model"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."insurer_mmv" ADD CONSTRAINT "insurer_mmv_body_type_id_fkey" FOREIGN KEY ("body_type_id") REFERENCES "public"."insurer_body_type"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."insurer_mmv" ADD CONSTRAINT "insurer_mmv_body_style_id_fkey" FOREIGN KEY ("body_style_id") REFERENCES "public"."insurer_body_style"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."insurer_mmv" ADD CONSTRAINT "insurer_mmv_fuel_type_id_fkey" FOREIGN KEY ("fuel_type_id") REFERENCES "public"."insurer_key_value_store"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."insurer_state" ADD CONSTRAINT "insurer_state_country_id_fkey" FOREIGN KEY ("country_id") REFERENCES "public"."insurer_country"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."insurer_district" ADD CONSTRAINT "insurer_district_state_id_fkey" FOREIGN KEY ("state_id") REFERENCES "public"."insurer_state"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."insurer_city" ADD CONSTRAINT "insurer_city_district_id_fkey" FOREIGN KEY ("district_id") REFERENCES "public"."insurer_district"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."insurer_pincode" ADD CONSTRAINT "insurer_pincode_city_id_fkey" FOREIGN KEY ("city_id") REFERENCES "public"."insurer_city"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."insurer_pincode" ADD CONSTRAINT "insurer_pincode_district_id_fkey" FOREIGN KEY ("district_id") REFERENCES "public"."insurer_district"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."insurer_pincode" ADD CONSTRAINT "insurer_pincode_state_id_fkey" FOREIGN KEY ("state_id") REFERENCES "public"."insurer_state"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."insurer_pincode" ADD CONSTRAINT "insurer_pincode_country_id_fkey" FOREIGN KEY ("country_id") REFERENCES "public"."insurer_country"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."insurer_rto" ADD CONSTRAINT "insurer_rto_city_id_fkey" FOREIGN KEY ("city_id") REFERENCES "public"."insurer_city"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."insurer_rto" ADD CONSTRAINT "insurer_rto_district_id_fkey" FOREIGN KEY ("district_id") REFERENCES "public"."insurer_district"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."insurer_rto" ADD CONSTRAINT "insurer_rto_state_id_fkey" FOREIGN KEY ("state_id") REFERENCES "public"."insurer_state"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."insurer_rto" ADD CONSTRAINT "insurer_rto_rto_region_id_fkey" FOREIGN KEY ("rto_region_id") REFERENCES "public"."insurer_key_value_store"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."insurer_rto" ADD CONSTRAINT "insurer_rto_rto_zone_id_fkey" FOREIGN KEY ("rto_zone_id") REFERENCES "public"."insurer_key_value_store"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."insurer_bank_branch" ADD CONSTRAINT "insurer_bank_branch_bank_id_fkey" FOREIGN KEY ("bank_id") REFERENCES "public"."insurer_bank"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."insurer_key_value_store" ADD CONSTRAINT "insurer_key_value_store_category_id_fkey" FOREIGN KEY ("category_id") REFERENCES "public"."insurer_key_value_category"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."insurer_key_value_store" ADD CONSTRAINT "insurer_key_value_store_parent_key_id_fkey" FOREIGN KEY ("parent_key_id") REFERENCES "public"."insurer_key_value_store"("id") ON DELETE SET NULL ON UPDATE CASCADE;
