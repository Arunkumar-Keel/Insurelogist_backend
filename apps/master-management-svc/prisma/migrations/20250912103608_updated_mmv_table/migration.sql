/*
  Warnings:

  - You are about to drop the column `status` on the `motor_make` table. All the data in the column will be lost.
  - You are about to drop the column `status` on the `motor_model` table. All the data in the column will be lost.
  - You are about to drop the column `ipl_city_id` on the `motor_rto` table. All the data in the column will be lost.
  - You are about to drop the column `status` on the `motor_variant` table. All the data in the column will be lost.
  - Added the required column `ipl_district_id` to the `motor_rto` table without a default value. This is not possible if the table is not empty.

*/
-- AlterTable
ALTER TABLE "public"."motor_make" DROP COLUMN "status",
ADD COLUMN     "active" BOOLEAN NOT NULL DEFAULT true;

-- AlterTable
ALTER TABLE "public"."motor_model" DROP COLUMN "status",
ADD COLUMN     "active" BOOLEAN NOT NULL DEFAULT true;

-- AlterTable
ALTER TABLE "public"."motor_rto" DROP COLUMN "ipl_city_id",
ADD COLUMN     "ipl_district_id" TEXT NOT NULL;

-- AlterTable
ALTER TABLE "public"."motor_variant" DROP COLUMN "status",
ADD COLUMN     "active" BOOLEAN NOT NULL DEFAULT true;
