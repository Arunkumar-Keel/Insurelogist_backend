-- AlterTable
ALTER TABLE "general_insurer" ADD COLUMN     "is_health" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "is_motor" BOOLEAN NOT NULL DEFAULT false;
