-- CreateEnum
CREATE TYPE "DocumentType" AS ENUM ('brochure', 'policy_wording', 'prospectus', 'claim_form', 'proposal_form', 'other');

-- CreateTable
CREATE TABLE "general_document" (
    "id" TEXT NOT NULL,
    "entity_type_id" TEXT NOT NULL,
    "entity_id" TEXT NOT NULL,
    "document_type" "DocumentType" NOT NULL,
    "title" TEXT NOT NULL,
    "uin" TEXT,
    "version" TEXT,
    "language" TEXT DEFAULT 'en',
    "file_url" TEXT NOT NULL,
    "file_size_bytes" INTEGER,
    "effective_from" TIMESTAMP(3),
    "effective_to" TIMESTAMP(3),
    "sort_order" INTEGER NOT NULL DEFAULT 0,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "is_deleted" BOOLEAN NOT NULL DEFAULT false,
    "created_by" TEXT,
    "updated_by" TEXT,
    "deleted_by" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    "deleted_at" TIMESTAMP(3),

    CONSTRAINT "general_document_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "general_document_entity_type_id_entity_id_idx" ON "general_document"("entity_type_id", "entity_id");

-- CreateIndex
CREATE INDEX "general_document_document_type_idx" ON "general_document"("document_type");

-- CreateIndex
CREATE INDEX "general_document_uin_idx" ON "general_document"("uin");

-- CreateIndex
CREATE INDEX "general_document_is_active_idx" ON "general_document"("is_active");

-- CreateIndex
CREATE INDEX "general_document_is_deleted_idx" ON "general_document"("is_deleted");

-- AddForeignKey
ALTER TABLE "general_document" ADD CONSTRAINT "general_document_entity_type_id_fkey" FOREIGN KEY ("entity_type_id") REFERENCES "general_entity_type"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
