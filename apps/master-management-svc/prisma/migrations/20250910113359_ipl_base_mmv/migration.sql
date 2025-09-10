/*
  Warnings:

  - You are about to drop the column `ipl_vehicle_category` on the `motor_make` table. All the data in the column will be lost.
  - You are about to drop the column `ipl_vehicle_category` on the `motor_model` table. All the data in the column will be lost.
  - You are about to drop the column `ipl_vehicle_category` on the `motor_variant` table. All the data in the column will be lost.
  - Added the required column `ipl_vehicle_category_id` to the `motor_make` table without a default value. This is not possible if the table is not empty.
  - Added the required column `ipl_vehicle_category_id` to the `motor_model` table without a default value. This is not possible if the table is not empty.
  - Added the required column `ipl_vehicle_category_id` to the `motor_variant` table without a default value. This is not possible if the table is not empty.

*/
-- AlterTable
ALTER TABLE "public"."motor_make" DROP COLUMN "ipl_vehicle_category",
ADD COLUMN     "ipl_vehicle_category_id" TEXT NOT NULL;

-- AlterTable
ALTER TABLE "public"."motor_model" DROP COLUMN "ipl_vehicle_category",
ADD COLUMN     "ipl_vehicle_category_id" TEXT NOT NULL;

-- AlterTable
ALTER TABLE "public"."motor_variant" DROP COLUMN "ipl_vehicle_category",
ADD COLUMN     "ipl_vehicle_category_id" TEXT NOT NULL;

-- CreateTable
CREATE TABLE "public"."motor_rto" (
    "ipl_rto_id" TEXT NOT NULL,
    "ipl_city_id" TEXT NOT NULL,
    "ipl_state_id" TEXT NOT NULL,
    "display_name" TEXT NOT NULL,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "motor_rto_pkey" PRIMARY KEY ("ipl_rto_id")
);

-- CreateIndex
CREATE UNIQUE INDEX "motor_rto_ipl_rto_id_key" ON "public"."motor_rto"("ipl_rto_id");
