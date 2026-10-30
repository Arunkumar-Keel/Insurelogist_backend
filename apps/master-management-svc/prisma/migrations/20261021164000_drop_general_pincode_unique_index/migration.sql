-- Drop the unique index on general_pincode (pincode)
DROP INDEX IF EXISTS "general_pincode_unique";
DROP INDEX IF EXISTS "general_pincode_pincode_isdeleted_key";

-- Create a non-unique index on pincode for fast lookups
CREATE INDEX IF NOT EXISTS "general_pincode_pincode_idx" ON "general_pincode"("pincode");
