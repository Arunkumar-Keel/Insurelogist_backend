-- CreateTable
CREATE TABLE "motor_category_relation" (
    "id" TEXT NOT NULL,
    "child_category_id" TEXT NOT NULL,
    "parent_category_id" TEXT NOT NULL,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "motor_category_relation_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "insurer_coverage" (
    "id" TEXT NOT NULL,
    "ipl_insurer_id" TEXT NOT NULL,
    "ipl_coverage_id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "ins_coverage_id" TEXT NOT NULL,
    "ipl_coverage_type_id" TEXT NOT NULL,
    "coverage_type_id" TEXT NOT NULL,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "deleted" BOOLEAN NOT NULL DEFAULT false,
    "created_by" TEXT,
    "updated_by" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "insurer_coverage_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "insurer_discount" (
    "id" TEXT NOT NULL,
    "ipl_insurer_id" TEXT NOT NULL,
    "ipl_discount_id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "ins_discount_id" TEXT NOT NULL,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "deleted" BOOLEAN NOT NULL DEFAULT false,
    "created_by" TEXT,
    "updated_by" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "insurer_discount_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "insurer_addon_map" (
    "id" TEXT NOT NULL,
    "internal_product_id" TEXT NOT NULL,
    "ipl_product_id" TEXT NOT NULL,
    "insurer_addon_id" TEXT NOT NULL,
    "internal_policy_type_id" TEXT NOT NULL,
    "ipl_policy_type_id" TEXT NOT NULL,

    CONSTRAINT "insurer_addon_map_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "insurer_coverage_map" (
    "id" TEXT NOT NULL,
    "internal_product_id" TEXT NOT NULL,
    "ipl_product_id" TEXT NOT NULL,
    "insurer_coverage_id" TEXT NOT NULL,
    "internal_policy_type_id" TEXT NOT NULL,
    "ipl_policy_type_id" TEXT NOT NULL,

    CONSTRAINT "insurer_coverage_map_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "insurer_discount_map" (
    "id" TEXT NOT NULL,
    "internal_product_id" TEXT NOT NULL,
    "ipl_product_id" TEXT NOT NULL,
    "insurer_discount_id" TEXT NOT NULL,
    "internal_policy_type_id" TEXT NOT NULL,
    "ipl_policy_type_id" TEXT NOT NULL,

    CONSTRAINT "insurer_discount_map_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "motor_category_relation_child_category_id_parent_category_i_key" ON "motor_category_relation"("child_category_id", "parent_category_id");

-- CreateIndex
CREATE INDEX "insurer_coverage_ipl_insurer_id_idx" ON "insurer_coverage"("ipl_insurer_id");

-- CreateIndex
CREATE INDEX "insurer_coverage_ipl_coverage_id_idx" ON "insurer_coverage"("ipl_coverage_id");

-- CreateIndex
CREATE INDEX "insurer_coverage_coverage_type_id_idx" ON "insurer_coverage"("coverage_type_id");

-- CreateIndex
CREATE INDEX "insurer_coverage_active_deleted_idx" ON "insurer_coverage"("active", "deleted");

-- CreateIndex
CREATE INDEX "insurer_discount_ipl_insurer_id_idx" ON "insurer_discount"("ipl_insurer_id");

-- CreateIndex
CREATE INDEX "insurer_discount_ipl_discount_id_idx" ON "insurer_discount"("ipl_discount_id");

-- CreateIndex
CREATE INDEX "insurer_discount_ins_discount_id_idx" ON "insurer_discount"("ins_discount_id");

-- CreateIndex
CREATE INDEX "insurer_discount_active_deleted_idx" ON "insurer_discount"("active", "deleted");

-- CreateIndex
CREATE UNIQUE INDEX "insurer_addon_map_internal_product_id_insurer_addon_id_key" ON "insurer_addon_map"("internal_product_id", "insurer_addon_id");

-- CreateIndex
CREATE UNIQUE INDEX "insurer_coverage_map_internal_product_id_insurer_coverage_i_key" ON "insurer_coverage_map"("internal_product_id", "insurer_coverage_id");

-- CreateIndex
CREATE UNIQUE INDEX "insurer_discount_map_internal_product_id_insurer_discount_i_key" ON "insurer_discount_map"("internal_product_id", "insurer_discount_id");

-- AddForeignKey
ALTER TABLE "motor_category_relation" ADD CONSTRAINT "motor_category_relation_child_category_id_fkey" FOREIGN KEY ("child_category_id") REFERENCES "insurer_key_value_category"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "motor_category_relation" ADD CONSTRAINT "motor_category_relation_parent_category_id_fkey" FOREIGN KEY ("parent_category_id") REFERENCES "insurer_key_value_category"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "insurer_addon_map" ADD CONSTRAINT "insurer_addon_map_insurer_addon_id_fkey" FOREIGN KEY ("insurer_addon_id") REFERENCES "insurer_addon"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "insurer_coverage_map" ADD CONSTRAINT "insurer_coverage_map_insurer_coverage_id_fkey" FOREIGN KEY ("insurer_coverage_id") REFERENCES "insurer_coverage"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "insurer_discount_map" ADD CONSTRAINT "insurer_discount_map_insurer_discount_id_fkey" FOREIGN KEY ("insurer_discount_id") REFERENCES "insurer_discount"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
