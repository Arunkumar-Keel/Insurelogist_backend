-- CreateEnum
CREATE TYPE "public"."MmvAliasSource" AS ENUM ('VAHAN', 'AZLOGICS', 'SYSTEM');

-- CreateTable
CREATE TABLE "public"."mmv_variant_alias" (
    "id" TEXT NOT NULL,
    "m_variant_id" TEXT NOT NULL,
    "alias_text" TEXT NOT NULL,
    "source" "public"."MmvAliasSource" DEFAULT 'AZLOGICS',
    "confidence" DECIMAL(65,30) NOT NULL DEFAULT 1.0,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "is_deleted" BOOLEAN NOT NULL DEFAULT false,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "mmv_variant_alias_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "mmv_variant_alias_m_variant_id_idx" ON "public"."mmv_variant_alias"("m_variant_id");
