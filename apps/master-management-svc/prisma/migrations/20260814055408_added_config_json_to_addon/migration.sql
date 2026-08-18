-- AlterTable
ALTER TABLE "general_addon" ADD COLUMN     "config" JSONB,
ALTER COLUMN "motor_category_id" DROP NOT NULL;
