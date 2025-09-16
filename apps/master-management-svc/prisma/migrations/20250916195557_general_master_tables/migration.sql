/*
  Warnings:

  - Added the required column `city_id` to the `motor_rto` table without a default value. This is not possible if the table is not empty.
  - Added the required column `district_id` to the `motor_rto` table without a default value. This is not possible if the table is not empty.
  - Added the required column `state_id` to the `motor_rto` table without a default value. This is not possible if the table is not empty.

*/
-- AlterTable
ALTER TABLE "public"."motor_rto" ADD COLUMN     "city_id" TEXT NOT NULL,
ADD COLUMN     "district_id" TEXT NOT NULL,
ADD COLUMN     "state_id" TEXT NOT NULL;

-- CreateTable
CREATE TABLE "public"."general_country" (
    "id" TEXT NOT NULL,
    "ipl_country_id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "code" TEXT,
    "display_name" TEXT NOT NULL,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "deleted" BOOLEAN NOT NULL DEFAULT false,
    "created_by" TEXT,
    "updated_by" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "general_country_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."general_state" (
    "id" TEXT NOT NULL,
    "ipl_country_id" TEXT NOT NULL,
    "country_id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "display_name" TEXT NOT NULL,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "deleted" BOOLEAN NOT NULL DEFAULT false,
    "created_by" TEXT,
    "updated_by" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "general_state_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."general_district" (
    "id" TEXT NOT NULL,
    "ipl_district_id" TEXT NOT NULL,
    "state_id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "display_name" TEXT NOT NULL,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "deleted" BOOLEAN NOT NULL DEFAULT false,
    "created_by" TEXT,
    "updated_by" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "general_district_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."general_city" (
    "id" TEXT NOT NULL,
    "ipl_city_id" TEXT NOT NULL,
    "district_id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "display_name" TEXT NOT NULL,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "deleted" BOOLEAN NOT NULL DEFAULT false,
    "created_by" TEXT,
    "updated_by" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "general_city_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."general_pincode" (
    "id" TEXT NOT NULL,
    "city_id" TEXT NOT NULL,
    "district_id" TEXT NOT NULL,
    "state_id" TEXT NOT NULL,
    "country_id" TEXT NOT NULL,
    "pin_code" TEXT NOT NULL,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "deleted" BOOLEAN NOT NULL DEFAULT false,
    "created_by" TEXT,
    "updated_by" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "general_pincode_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."general_address" (
    "id" TEXT NOT NULL,
    "address_line1" TEXT NOT NULL,
    "address_line2" TEXT,
    "landmark" TEXT,
    "pin_code_id" TEXT NOT NULL,
    "city_id" TEXT NOT NULL,
    "district_id" TEXT NOT NULL,
    "state_id" TEXT NOT NULL,
    "country_id" TEXT NOT NULL,
    "latitude" DOUBLE PRECISION,
    "longitude" DOUBLE PRECISION,
    "address_type_id" TEXT,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "deleted" BOOLEAN NOT NULL DEFAULT false,
    "created_by" TEXT,
    "updated_by" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "general_address_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."general_entity_type" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "deleted" BOOLEAN NOT NULL DEFAULT false,
    "createdBy" TEXT,
    "updatedBy" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "general_entity_type_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."general_address_mapping" (
    "id" TEXT NOT NULL,
    "address_id" TEXT NOT NULL,
    "entity_id" TEXT NOT NULL,
    "entity_type_id" TEXT NOT NULL,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "deleted" BOOLEAN NOT NULL DEFAULT false,
    "createdBy" TEXT,
    "updatedBy" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "general_address_mapping_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."general_bank" (
    "id" TEXT NOT NULL,
    "ipl_bank_id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "deleted" BOOLEAN NOT NULL DEFAULT false,
    "createdBy" TEXT,
    "updatedBy" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "general_bank_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."general_bank_branch" (
    "id" TEXT NOT NULL,
    "ipl_bank_branch_id" TEXT NOT NULL,
    "bank_id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "code" TEXT,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "deleted" BOOLEAN NOT NULL DEFAULT false,
    "createdBy" TEXT,
    "updatedBy" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "general_bank_branch_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "general_country_name_key" ON "public"."general_country"("name");

-- CreateIndex
CREATE UNIQUE INDEX "general_country_code_key" ON "public"."general_country"("code");

-- CreateIndex
CREATE INDEX "general_state_country_id_idx" ON "public"."general_state"("country_id");

-- CreateIndex
CREATE UNIQUE INDEX "general_state_country_id_name_key" ON "public"."general_state"("country_id", "name");

-- CreateIndex
CREATE UNIQUE INDEX "general_state_country_id_code_key" ON "public"."general_state"("country_id", "code");

-- CreateIndex
CREATE INDEX "general_district_state_id_idx" ON "public"."general_district"("state_id");

-- CreateIndex
CREATE UNIQUE INDEX "general_district_state_id_name_key" ON "public"."general_district"("state_id", "name");

-- CreateIndex
CREATE INDEX "general_city_district_id_idx" ON "public"."general_city"("district_id");

-- CreateIndex
CREATE UNIQUE INDEX "general_city_district_id_name_key" ON "public"."general_city"("district_id", "name");

-- CreateIndex
CREATE INDEX "general_pincode_district_id_pin_code_idx" ON "public"."general_pincode"("district_id", "pin_code");

-- CreateIndex
CREATE INDEX "general_pincode_state_id_pin_code_idx" ON "public"."general_pincode"("state_id", "pin_code");

-- CreateIndex
CREATE UNIQUE INDEX "general_pincode_pin_code_city_id_key" ON "public"."general_pincode"("pin_code", "city_id");

-- CreateIndex
CREATE INDEX "idx_geo_dept" ON "public"."general_address"("pin_code_id", "city_id", "district_id", "state_id", "country_id", "address_type_id", "active", "deleted");

-- CreateIndex
CREATE INDEX "idx_type_status" ON "public"."general_address"("address_type_id", "active", "deleted");

-- CreateIndex
CREATE UNIQUE INDEX "general_entity_type_name_key" ON "public"."general_entity_type"("name");

-- CreateIndex
CREATE INDEX "idx_entity_address" ON "public"."general_address_mapping"("entity_id", "entity_type_id", "active", "deleted");

-- CreateIndex
CREATE UNIQUE INDEX "general_address_mapping_entity_id_entity_type_id_address_id_key" ON "public"."general_address_mapping"("entity_id", "entity_type_id", "address_id");

-- CreateIndex
CREATE UNIQUE INDEX "general_bank_name_key" ON "public"."general_bank"("name");

-- CreateIndex
CREATE UNIQUE INDEX "general_bank_branch_code_key" ON "public"."general_bank_branch"("code");

-- CreateIndex
CREATE INDEX "general_bank_branch_bank_id_active_deleted_idx" ON "public"."general_bank_branch"("bank_id", "active", "deleted");

-- CreateIndex
CREATE UNIQUE INDEX "general_bank_branch_bank_id_name_key" ON "public"."general_bank_branch"("bank_id", "name");

-- AddForeignKey
ALTER TABLE "public"."general_state" ADD CONSTRAINT "general_state_country_id_fkey" FOREIGN KEY ("country_id") REFERENCES "public"."general_country"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."general_district" ADD CONSTRAINT "general_district_state_id_fkey" FOREIGN KEY ("state_id") REFERENCES "public"."general_state"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."general_city" ADD CONSTRAINT "general_city_district_id_fkey" FOREIGN KEY ("district_id") REFERENCES "public"."general_district"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."general_pincode" ADD CONSTRAINT "general_pincode_city_id_fkey" FOREIGN KEY ("city_id") REFERENCES "public"."general_city"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."general_pincode" ADD CONSTRAINT "general_pincode_district_id_fkey" FOREIGN KEY ("district_id") REFERENCES "public"."general_district"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."general_pincode" ADD CONSTRAINT "general_pincode_state_id_fkey" FOREIGN KEY ("state_id") REFERENCES "public"."general_state"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."general_pincode" ADD CONSTRAINT "general_pincode_country_id_fkey" FOREIGN KEY ("country_id") REFERENCES "public"."general_country"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."general_address" ADD CONSTRAINT "general_address_pin_code_id_fkey" FOREIGN KEY ("pin_code_id") REFERENCES "public"."general_pincode"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."general_address" ADD CONSTRAINT "general_address_city_id_fkey" FOREIGN KEY ("city_id") REFERENCES "public"."general_city"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."general_address" ADD CONSTRAINT "general_address_district_id_fkey" FOREIGN KEY ("district_id") REFERENCES "public"."general_district"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."general_address" ADD CONSTRAINT "general_address_state_id_fkey" FOREIGN KEY ("state_id") REFERENCES "public"."general_state"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."general_address" ADD CONSTRAINT "general_address_country_id_fkey" FOREIGN KEY ("country_id") REFERENCES "public"."general_country"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."general_address_mapping" ADD CONSTRAINT "general_address_mapping_address_id_fkey" FOREIGN KEY ("address_id") REFERENCES "public"."general_address"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."general_address_mapping" ADD CONSTRAINT "general_address_mapping_entity_type_id_fkey" FOREIGN KEY ("entity_type_id") REFERENCES "public"."general_entity_type"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."general_address_mapping" ADD CONSTRAINT "general_address_mapping_entity_id_fkey" FOREIGN KEY ("entity_id") REFERENCES "public"."general_bank_branch"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."general_bank_branch" ADD CONSTRAINT "general_bank_branch_bank_id_fkey" FOREIGN KEY ("bank_id") REFERENCES "public"."general_bank"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."motor_rto" ADD CONSTRAINT "motor_rto_city_id_fkey" FOREIGN KEY ("city_id") REFERENCES "public"."general_city"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."motor_rto" ADD CONSTRAINT "motor_rto_district_id_fkey" FOREIGN KEY ("district_id") REFERENCES "public"."general_district"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."motor_rto" ADD CONSTRAINT "motor_rto_state_id_fkey" FOREIGN KEY ("state_id") REFERENCES "public"."general_state"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
