/*
  Warnings:

  - You are about to drop the column `payload_example` on the `api_operations` table. All the data in the column will be lost.

*/
-- AlterTable
ALTER TABLE "api_operations" DROP COLUMN "payload_example",
ADD COLUMN     "req_template" JSONB;
