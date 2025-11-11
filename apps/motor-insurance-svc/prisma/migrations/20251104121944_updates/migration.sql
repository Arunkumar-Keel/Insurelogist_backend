/*
  Warnings:

  - Added the required column `code` to the `insurer_key_value_category` table without a default value. This is not possible if the table is not empty.

*/
-- AlterTable
ALTER TABLE "insurer_key_value_category" ADD COLUMN     "code" TEXT NOT NULL;
