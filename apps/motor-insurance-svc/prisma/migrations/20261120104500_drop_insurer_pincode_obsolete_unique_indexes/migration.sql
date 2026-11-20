-- Drop old code-only and pincode-only unique indexes on insurer_pincode
DROP INDEX IF EXISTS "insurer_pincode_code_unique";
DROP INDEX IF EXISTS "insurer_pincode_pincode_unique";

-- Recreate composite partial unique index including the general pincode ID
-- This allows different general pincodes to share insurer code (e.g. DL for Delhi) while preventing duplicate mappings
CREATE UNIQUE INDEX IF NOT EXISTS "insurer_pincode_composite_unique"
ON "insurer_pincode" ("g_insurer_id", "g_pincode_id", "code")
WHERE "is_deleted" = false;

-- Additional non-unique index for fast lookup by code
CREATE INDEX IF NOT EXISTS "insurer_pincode_code_idx" ON "insurer_pincode"("code");
