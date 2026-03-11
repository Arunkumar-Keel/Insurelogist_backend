CREATE EXTENSION IF NOT EXISTS pg_trgm;

CREATE INDEX mmv_variant_alias_trgm_idx
ON mmv_variant_alias
USING GIN (alias_text gin_trgm_ops)
WHERE is_deleted = false;
