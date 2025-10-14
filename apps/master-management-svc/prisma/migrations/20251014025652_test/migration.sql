/*
  Warnings:

  - You are about to drop the column `pin_code` on the `general_pincode` table. All the data in the column will be lost.
  - A unique constraint covering the columns `[pincode,city_id]` on the table `general_pincode` will be added. If there are existing duplicate values, this will fail.
  - Added the required column `pincode` to the `general_pincode` table without a default value. This is not possible if the table is not empty.

*/
-- DropIndex
DROP INDEX "public"."general_pincode_district_id_pin_code_idx";

-- DropIndex
DROP INDEX "public"."general_pincode_ipl_pincode_id_key";

-- DropIndex
DROP INDEX "public"."general_pincode_pin_code_city_id_key";

-- DropIndex
DROP INDEX "public"."general_pincode_state_id_pin_code_idx";

-- AlterTable
ALTER TABLE "public"."general_pincode" DROP COLUMN "pin_code",
ADD COLUMN     "pincode" TEXT NOT NULL;

-- CreateIndex
CREATE INDEX "general_pincode_district_id_pincode_idx" ON "public"."general_pincode"("district_id", "pincode");

-- CreateIndex
CREATE INDEX "general_pincode_state_id_pincode_idx" ON "public"."general_pincode"("state_id", "pincode");

-- CreateIndex
CREATE UNIQUE INDEX "general_pincode_pincode_city_id_key" ON "public"."general_pincode"("pincode", "city_id");
