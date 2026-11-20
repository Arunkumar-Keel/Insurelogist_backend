-- Drop old code-only and duplicate name indexes on insurer geographic tables
DROP INDEX IF EXISTS "insurer_state_code_unique";
DROP INDEX IF EXISTS "insurer_state_statecode_unique";
DROP INDEX IF EXISTS "insurer_district_code_unique";
DROP INDEX IF EXISTS "insurer_district_name_unique";
DROP INDEX IF EXISTS "insurer_city_code_unique";
DROP INDEX IF EXISTS "insurer_city_name_unique";

-- Recreate composite partial unique indexes including the general entity ID
-- This allows different general states/districts/cities to map to the same insurer code while preventing duplicate mappings
CREATE UNIQUE INDEX IF NOT EXISTS "insurer_state_composite_unique"
ON "insurer_state" ("g_insurer_id", "g_state_id", "code")
WHERE "is_deleted" = false;

CREATE UNIQUE INDEX IF NOT EXISTS "insurer_district_composite_unique"
ON "insurer_district" ("g_insurer_id", "g_district_id", "code")
WHERE "is_deleted" = false;

CREATE UNIQUE INDEX IF NOT EXISTS "insurer_city_composite_unique"
ON "insurer_city" ("g_insurer_id", "g_city_id", "code")
WHERE "is_deleted" = false;

-- Additional non-unique index for fast lookup by code
CREATE INDEX IF NOT EXISTS "insurer_state_code_idx" ON "insurer_state"("code");
CREATE INDEX IF NOT EXISTS "insurer_district_code_idx" ON "insurer_district"("code");
CREATE INDEX IF NOT EXISTS "insurer_city_code_idx" ON "insurer_city"("code");

