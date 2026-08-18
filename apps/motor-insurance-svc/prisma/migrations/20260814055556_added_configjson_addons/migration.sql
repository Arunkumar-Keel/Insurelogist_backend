-- DropIndex
DROP INDEX "public"."insurer_addon_name_idx";

-- AlterTable
ALTER TABLE "insurer_addon" ADD COLUMN     "config" JSONB;
