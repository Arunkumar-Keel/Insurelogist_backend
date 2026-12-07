-- Drop legacy 1-to-1 partial unique indexes that block multiple insurer codes per master entity.
-- Composite indexes ("g_insurer_id", "g_*_id", "code") created in 20261120004500 and 20261120104500
-- remain active to prevent true duplicate entries.

DROP INDEX IF EXISTS "insurer_state_state_unique";
DROP INDEX IF EXISTS "insurer_district_district_unique";
DROP INDEX IF EXISTS "insurer_city_city_unique";
DROP INDEX IF EXISTS "insurer_pincode_pin_unique";
