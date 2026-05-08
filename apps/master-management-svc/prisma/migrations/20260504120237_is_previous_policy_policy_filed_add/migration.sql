/*
  Warnings:

  - Added the required column `is_previous_policy` to the `general_coverage` table without a default value. This is not possible if the table is not empty.

*/
-- AlterTable
ALTER TABLE "general_coverage" ADD COLUMN     "is_previous_policy" BOOLEAN NOT NULL;

-- CreateIndex
CREATE INDEX "general_coverage_is_previous_policy_idx" ON "general_coverage"("is_previous_policy");
