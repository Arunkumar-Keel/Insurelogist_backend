-- DropIndex
DROP INDEX "public"."idx_motor_variant_normalized_mmv_trgm";

-- AlterTable
ALTER TABLE "public"."motor_variant" ALTER COLUMN "normalized_mmv" SET DEFAULT '';
