/*
  Warnings:

  - You are about to drop the `vehicle_make` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `vehicle_model` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `vehicle_variant` table. If the table is not empty, all the data it contains will be lost.

*/
-- DropForeignKey
ALTER TABLE "public"."vehicle_model" DROP CONSTRAINT "vehicle_model_ipl_make_id_fkey";

-- DropForeignKey
ALTER TABLE "public"."vehicle_variant" DROP CONSTRAINT "vehicle_variant_ipl_model_id_fkey";

-- DropTable
DROP TABLE "public"."vehicle_make";

-- DropTable
DROP TABLE "public"."vehicle_model";

-- DropTable
DROP TABLE "public"."vehicle_variant";

-- CreateTable
CREATE TABLE "public"."motor_make" (
    "ipl_make_id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "logo" TEXT,
    "ipl_vehicle_category" TEXT NOT NULL,
    "status" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "motor_make_pkey" PRIMARY KEY ("ipl_make_id")
);

-- CreateTable
CREATE TABLE "public"."motor_model" (
    "ipl_model_id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "ipl_vehicle_category" TEXT NOT NULL,
    "status" BOOLEAN NOT NULL DEFAULT true,
    "ipl_make_id" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "motor_model_pkey" PRIMARY KEY ("ipl_model_id")
);

-- CreateTable
CREATE TABLE "public"."motor_variant" (
    "ipl_variant_id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "launch_year" INTEGER,
    "ipl_vehicle_category" TEXT NOT NULL,
    "status" BOOLEAN NOT NULL DEFAULT true,
    "ipl_model_id" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "motor_variant_pkey" PRIMARY KEY ("ipl_variant_id")
);

-- CreateIndex
CREATE UNIQUE INDEX "motor_model_name_ipl_make_id_key" ON "public"."motor_model"("name", "ipl_make_id");

-- CreateIndex
CREATE UNIQUE INDEX "motor_variant_name_ipl_model_id_key" ON "public"."motor_variant"("name", "ipl_model_id");

-- AddForeignKey
ALTER TABLE "public"."motor_model" ADD CONSTRAINT "motor_model_ipl_make_id_fkey" FOREIGN KEY ("ipl_make_id") REFERENCES "public"."motor_make"("ipl_make_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."motor_variant" ADD CONSTRAINT "motor_variant_ipl_model_id_fkey" FOREIGN KEY ("ipl_model_id") REFERENCES "public"."motor_model"("ipl_model_id") ON DELETE RESTRICT ON UPDATE CASCADE;
