-- Drop individual unique indexes
DROP INDEX IF EXISTS insurer_rto_rtoid_unique;
DROP INDEX IF EXISTS insurer_rto_rtocode_unique;
DROP INDEX IF EXISTS insurer_rto_code_unique;
DROP INDEX IF EXISTS insurer_rto_rtoname_unique;
DROP INDEX IF EXISTS insurer_rto_composite_unique;

-- Create composite partial unique index on (g_insurer_id, m_rto_id, code, rto_code, rto_name)
CREATE UNIQUE INDEX insurer_rto_composite_unique
ON insurer_rto (g_insurer_id, m_rto_id, code, rto_code, rto_name)
WHERE is_deleted = false;
