/*
  Warnings:

  - Added the required column `code` to the `general_key_value_category` table without a default value. This is not possible if the table is not empty.
  - Added the required column `code` to the `motor_key_value_category` table without a default value. This is not possible if the table is not empty.

*/
-- AlterTable
ALTER TABLE "general_insurer" ALTER COLUMN "website_url" DROP NOT NULL;

-- AlterTable
ALTER TABLE "general_key_value_category" ADD COLUMN     "code" TEXT NOT NULL;

-- AlterTable
ALTER TABLE "motor_key_value_category" ADD COLUMN     "code" TEXT NOT NULL;
