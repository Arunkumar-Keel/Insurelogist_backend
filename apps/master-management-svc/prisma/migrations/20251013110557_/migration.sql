/*
  Warnings:

  - A unique constraint covering the columns `[ipl_pincode_id]` on the table `general_pincode` will be added. If there are existing duplicate values, this will fail.
  - Added the required column `ipl_pincode_id` to the `general_pincode` table without a default value. This is not possible if the table is not empty.

*/
-- AlterTable
ALTER TABLE "public"."general_pincode" ADD COLUMN     "ipl_pincode_id" TEXT NOT NULL;

-- CreateIndex
CREATE UNIQUE INDEX "general_pincode_ipl_pincode_id_key" ON "public"."general_pincode"("ipl_pincode_id");
