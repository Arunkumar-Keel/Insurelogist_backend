-- CreateTable
CREATE TABLE "public"."insurer_previous_insurer" (
    "id" TEXT NOT NULL,
    "ipl_insurer_id" TEXT NOT NULL,
    "ipl_prev_ins_id" TEXT NOT NULL,
    "prev_insurer_name" TEXT NOT NULL,
    "prev_ins_Id" TEXT NOT NULL,
    "ipl_business_type_id" TEXT NOT NULL,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "deleted" BOOLEAN NOT NULL DEFAULT false,
    "created_by" TEXT,
    "updated_by" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "insurer_previous_insurer_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "insurer_previous_insurer_ipl_insurer_id_idx" ON "public"."insurer_previous_insurer"("ipl_insurer_id");

-- CreateIndex
CREATE INDEX "insurer_previous_insurer_ipl_prev_ins_id_idx" ON "public"."insurer_previous_insurer"("ipl_prev_ins_id");

-- CreateIndex
CREATE INDEX "insurer_previous_insurer_ipl_business_type_id_idx" ON "public"."insurer_previous_insurer"("ipl_business_type_id");

-- CreateIndex
CREATE INDEX "insurer_previous_insurer_active_deleted_idx" ON "public"."insurer_previous_insurer"("active", "deleted");
