-- AlterTable
ALTER TABLE "insurer_medical_question_link" ADD COLUMN     "config" JSONB,
ADD COLUMN     "repeat_mode" TEXT,
ADD COLUMN     "scope_override" TEXT;

