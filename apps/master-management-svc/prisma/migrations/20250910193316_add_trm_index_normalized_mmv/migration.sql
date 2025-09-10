ALTER TABLE "public"."motor_variant" ADD COLUMN     "normalized_mmv" TEXT NOT NULL;

CREATE EXTENSION IF NOT EXISTS pg_trgm;

CREATE INDEX IF NOT EXISTS idx_motor_variant_normalized_mmv_trgm
ON motor_variant
USING gin (normalized_mmv gin_trgm_ops);



-- UPDATE motor_variant v
-- SET full_name = LOWER(
--     REGEXP_REPLACE(
--       (SELECT mk.name FROM motor_make mk 
--         JOIN motor_model md ON md.ipl_make_id = mk.ipl_make_id
--         WHERE md.ipl_model_id = v.ipl_model_id) || ' ' ||
--       (SELECT md.name FROM motor_model md WHERE md.ipl_model_id = v.ipl_model_id) || ' ' ||
--       v.name,
--       '[^a-z0-9 ]', '', 'g'
--     )
-- );
