/*
  Warnings:

  - Added the required column `ipl_bank_id` to the `general_bank_branch` table without a default value. This is not possible if the table is not empty.
  - Added the required column `ipl_district_id` to the `general_city` table without a default value. This is not possible if the table is not empty.
  - Added the required column `ipl_state_id` to the `general_district` table without a default value. This is not possible if the table is not empty.
  - Added the required column `ipl_city_id` to the `general_pincode` table without a default value. This is not possible if the table is not empty.
  - Added the required column `ipl_country_id` to the `general_pincode` table without a default value. This is not possible if the table is not empty.
  - Added the required column `ipl_district_id` to the `general_pincode` table without a default value. This is not possible if the table is not empty.
  - Added the required column `ipl_state_id` to the `general_pincode` table without a default value. This is not possible if the table is not empty.
  - Added the required column `ipl_state_id` to the `general_state` table without a default value. This is not possible if the table is not empty.
  - Added the required column `ipl_rto_region_id` to the `motor_rto` table without a default value. This is not possible if the table is not empty.
  - Added the required column `ipl_rto_zone_id` to the `motor_rto` table without a default value. This is not possible if the table is not empty.
  - Added the required column `name` to the `motor_rto` table without a default value. This is not possible if the table is not empty.
  - Added the required column `rto_code` to the `motor_rto` table without a default value. This is not possible if the table is not empty.
  - Added the required column `rto_region` to the `motor_rto` table without a default value. This is not possible if the table is not empty.
  - Added the required column `rto_zone` to the `motor_rto` table without a default value. This is not possible if the table is not empty.
  - Added the required column `body_style_id` to the `motor_variant` table without a default value. This is not possible if the table is not empty.
  - Added the required column `body_type_id` to the `motor_variant` table without a default value. This is not possible if the table is not empty.
  - Added the required column `carrying_capacity` to the `motor_variant` table without a default value. This is not possible if the table is not empty.
  - Added the required column `engine_capacity` to the `motor_variant` table without a default value. This is not possible if the table is not empty.
  - Added the required column `fuel_type_id` to the `motor_variant` table without a default value. This is not possible if the table is not empty.
  - Added the required column `iib_code` to the `motor_variant` table without a default value. This is not possible if the table is not empty.
  - Added the required column `seat_capacity` to the `motor_variant` table without a default value. This is not possible if the table is not empty.
  - Added the required column `wheels` to the `motor_variant` table without a default value. This is not possible if the table is not empty.

*/
-- AlterTable
ALTER TABLE "public"."general_bank_branch" ADD COLUMN     "ipl_bank_id" TEXT NOT NULL;

-- AlterTable
ALTER TABLE "public"."general_city" ADD COLUMN     "ipl_district_id" TEXT NOT NULL;

-- AlterTable
ALTER TABLE "public"."general_district" ADD COLUMN     "ipl_state_id" TEXT NOT NULL;

-- AlterTable
ALTER TABLE "public"."general_pincode" ADD COLUMN     "ipl_city_id" TEXT NOT NULL,
ADD COLUMN     "ipl_country_id" TEXT NOT NULL,
ADD COLUMN     "ipl_district_id" TEXT NOT NULL,
ADD COLUMN     "ipl_state_id" TEXT NOT NULL;

-- AlterTable
ALTER TABLE "public"."general_state" ADD COLUMN     "ipl_state_id" TEXT NOT NULL;

-- AlterTable
ALTER TABLE "public"."motor_rto" ADD COLUMN     "ipl_rto_region_id" TEXT NOT NULL,
ADD COLUMN     "ipl_rto_zone_id" TEXT NOT NULL,
ADD COLUMN     "name" TEXT NOT NULL,
ADD COLUMN     "rto_code" TEXT NOT NULL,
ADD COLUMN     "rto_region" TEXT NOT NULL,
ADD COLUMN     "rto_zone" TEXT NOT NULL;

-- AlterTable
ALTER TABLE "public"."motor_variant" ADD COLUMN     "body_style_id" TEXT NOT NULL,
ADD COLUMN     "body_type_id" TEXT NOT NULL,
ADD COLUMN     "carrying_capacity" INTEGER NOT NULL,
ADD COLUMN     "engine_capacity" INTEGER NOT NULL,
ADD COLUMN     "fuel_type_id" TEXT NOT NULL,
ADD COLUMN     "iib_code" INTEGER NOT NULL,
ADD COLUMN     "seat_capacity" INTEGER NOT NULL,
ADD COLUMN     "wheels" INTEGER NOT NULL;

-- AddForeignKey
ALTER TABLE "public"."motor_rto" ADD CONSTRAINT "motor_rto_rto_region_fkey" FOREIGN KEY ("rto_region") REFERENCES "public"."motor_key_value_store"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."motor_rto" ADD CONSTRAINT "motor_rto_rto_zone_fkey" FOREIGN KEY ("rto_zone") REFERENCES "public"."motor_key_value_store"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
