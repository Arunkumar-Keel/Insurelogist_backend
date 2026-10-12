-- AlterTable
ALTER TABLE "thirdparty_audit" ADD COLUMN     "reference_number" TEXT;

-- CreateIndex
CREATE INDEX "thirdparty_audit_reference_number_idx" ON "thirdparty_audit"("reference_number");
