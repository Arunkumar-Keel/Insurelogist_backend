-- Allow empty / null variant name
ALTER TABLE motor_variant ALTER COLUMN "name" DROP NOT NULL;

-- Drop old restrictive unique index
DROP INDEX IF EXISTS motor_variant_name_model_unique;
DROP INDEX IF EXISTS motor_variant_name_motormodelid_isdeleted_key;
DROP INDEX IF EXISTS motor_variant_full_spec_unique;

-- Create composite partial unique index including fuel, engine, seat, and carrying capacity
CREATE UNIQUE INDEX motor_variant_full_spec_unique
ON motor_variant ("name", motor_model_id, fuel_type_id, engine_capacity, seat_capacity, carrying_capacity)
NULLS NOT DISTINCT
WHERE is_deleted = false;
