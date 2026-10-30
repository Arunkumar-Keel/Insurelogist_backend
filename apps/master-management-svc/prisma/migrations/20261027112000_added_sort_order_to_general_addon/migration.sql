-- AlterTable
ALTER TABLE "general_addon" ADD COLUMN IF NOT EXISTS "sort_order" INTEGER NOT NULL DEFAULT 0;

-- CreateIndex
CREATE INDEX IF NOT EXISTS "general_addon_sort_order_idx" ON "general_addon"("sort_order");
