-- AlterTable
ALTER TABLE "general_medical_question_map" ADD COLUMN     "config" JSONB,
ADD COLUMN     "repeat_mode" TEXT,
ADD COLUMN     "scope_override" TEXT;

