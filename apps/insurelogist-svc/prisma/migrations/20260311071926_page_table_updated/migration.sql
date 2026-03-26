-- CreateTable
CREATE TABLE "public"."pages" (
    "id" TEXT NOT NULL,
    "pageName" TEXT NOT NULL,
    "pageCode" TEXT NOT NULL,
    "description" TEXT,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "is_deleted" BOOLEAN NOT NULL DEFAULT false,
    "created_by" TEXT,
    "updated_by" TEXT,
    "deleted_by" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    "deleted_at" TIMESTAMP(3),

    CONSTRAINT "pages_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "pages_is_active_idx" ON "public"."pages"("is_active");

-- CreateIndex
CREATE INDEX "pages_is_deleted_idx" ON "public"."pages"("is_deleted");
