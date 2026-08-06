-- CreateTable
CREATE TABLE "public"."workflow_journey" (
    "id" TEXT NOT NULL,
    "g_product_id" TEXT NOT NULL,
    "g_sub_product_id" TEXT,
    "g_insurer_id" TEXT,
    "current_workflow_code" TEXT NOT NULL,
    "next_workflow_code" TEXT NOT NULL,
    "stage_sequence" INTEGER NOT NULL,
    "transition_condition" JSONB,
    "description" TEXT,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "is_deleted" BOOLEAN NOT NULL DEFAULT false,
    "created_by" TEXT,
    "updated_by" TEXT,
    "deleted_by" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    "deleted_at" TIMESTAMP(3),

    CONSTRAINT "workflow_journey_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "workflow_journey_g_product_id_g_insurer_id_current_workflow_idx" ON "public"."workflow_journey"("g_product_id", "g_insurer_id", "current_workflow_code");

-- CreateIndex
CREATE INDEX "workflow_journey_is_active_is_deleted_idx" ON "public"."workflow_journey"("is_active", "is_deleted");
