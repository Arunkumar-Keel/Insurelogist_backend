-- CreateEnum
CREATE TYPE "public"."RcDataSource" AS ENUM ('AZLOGICS');

-- CreateTable
CREATE TABLE "public"."rc_vehicle" (
    "id" TEXT NOT NULL,
    "registration_no" TEXT NOT NULL,
    "raw_rc_id" TEXT,
    "owner_name" TEXT,
    "father_name" TEXT,
    "permanent_address" TEXT,
    "present_address" TEXT,
    "registration_date" TIMESTAMP(3),
    "registration_location" TEXT,
    "rto_code_external" TEXT,
    "state_code" TEXT,
    "state_name" TEXT,
    "make_code" TEXT,
    "model_code" TEXT,
    "variant_code" TEXT,
    "make_name_vahan" TEXT,
    "model_name_vahan" TEXT,
    "body_type_description" TEXT,
    "fuel_description" TEXT,
    "vehicle_type" TEXT,
    "vehicle_category" TEXT,
    "vehicle_class_description" TEXT,
    "vehicle_color" TEXT,
    "manufacture_month" INTEGER,
    "manufacture_year" INTEGER,
    "cubic_capacity" INTEGER,
    "gross_weight" INTEGER,
    "unladen_weight" INTEGER,
    "wheelbase" INTEGER,
    "seating_capacity" INTEGER,
    "sleeper_capacity" INTEGER,
    "stand_capacity" INTEGER,
    "number_of_cylinders" INTEGER,
    "engine_number" TEXT,
    "chassis_number" TEXT,
    "insurance_company" TEXT,
    "insurance_policy_number" TEXT,
    "insurance_expiry_date" TIMESTAMP(3),
    "rc_expiry_date" TIMESTAMP(3),
    "rc_fit_upto" TIMESTAMP(3),
    "puc_no" TEXT,
    "puc_expiry_date" TIMESTAMP(3),
    "rc_status" TEXT,
    "blacklist_status" TEXT,
    "vehicle_age_text" TEXT,
    "norms_description" TEXT,
    "financer_name" TEXT,
    "extra" JSONB,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "is_deleted" BOOLEAN NOT NULL DEFAULT false,
    "created_by" TEXT,
    "updated_by" TEXT,
    "deleted_by" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    "deleted_at" TIMESTAMP(3),

    CONSTRAINT "rc_vehicle_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."rc_raw" (
    "id" TEXT NOT NULL,
    "registration_no" TEXT NOT NULL,
    "source" "public"."RcDataSource" NOT NULL DEFAULT 'AZLOGICS',
    "raw" JSONB NOT NULL,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "is_deleted" BOOLEAN NOT NULL DEFAULT false,
    "created_by" TEXT,
    "updated_by" TEXT,
    "deleted_by" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    "deleted_at" TIMESTAMP(3),

    CONSTRAINT "rc_raw_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "rc_vehicle_registration_no_idx" ON "public"."rc_vehicle"("registration_no");

-- CreateIndex
CREATE INDEX "rc_vehicle_make_code_model_code_variant_code_idx" ON "public"."rc_vehicle"("make_code", "model_code", "variant_code");

-- CreateIndex
CREATE INDEX "rc_vehicle_rto_code_external_state_code_idx" ON "public"."rc_vehicle"("rto_code_external", "state_code");

-- CreateIndex
CREATE INDEX "rc_vehicle_is_active_idx" ON "public"."rc_vehicle"("is_active");

-- CreateIndex
CREATE INDEX "rc_vehicle_is_deleted_idx" ON "public"."rc_vehicle"("is_deleted");

-- CreateIndex
CREATE INDEX "rc_raw_registration_no_idx" ON "public"."rc_raw"("registration_no");

-- CreateIndex
CREATE INDEX "rc_raw_is_active_idx" ON "public"."rc_raw"("is_active");

-- CreateIndex
CREATE INDEX "rc_raw_is_deleted_idx" ON "public"."rc_raw"("is_deleted");

-- AddForeignKey
ALTER TABLE "public"."rc_vehicle" ADD CONSTRAINT "rc_vehicle_raw_rc_id_fkey" FOREIGN KEY ("raw_rc_id") REFERENCES "public"."rc_raw"("id") ON DELETE SET NULL ON UPDATE CASCADE;
