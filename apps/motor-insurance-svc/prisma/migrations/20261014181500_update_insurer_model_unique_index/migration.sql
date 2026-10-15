-- Drop old code-only unique index
DROP INDEX IF EXISTS insurer_model_code_unique;
DROP INDEX IF EXISTS insurer_model_ginsurerid_code_isdeleted_key;
DROP INDEX IF EXISTS insurer_model_composite_unique;

-- Create composite partial unique index on (g_insurer_id, m_model_id, code, name)
CREATE UNIQUE INDEX insurer_model_composite_unique
ON insurer_model (g_insurer_id, m_model_id, code, "name")
WHERE is_deleted = false;
