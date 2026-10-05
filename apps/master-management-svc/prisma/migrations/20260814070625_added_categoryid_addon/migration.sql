-- AlterTable
ALTER TABLE "general_addon" ADD COLUMN     "category_id" TEXT,
ADD COLUMN     "is_general" BOOLEAN NOT NULL DEFAULT false;

-- CreateIndex
CREATE INDEX "general_addon_category_id_idx" ON "general_addon"("category_id");

-- CreateIndex
CREATE INDEX "general_addon_is_general_idx" ON "general_addon"("is_general");
