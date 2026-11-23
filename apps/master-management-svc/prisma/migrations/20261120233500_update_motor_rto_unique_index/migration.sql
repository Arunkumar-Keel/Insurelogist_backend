-- Drop old unique index on (name, rto_code)
DROP INDEX IF EXISTS motor_rto_name_code_unique;
DROP INDEX IF EXISTS motor_rto_name_rtocode_isdeleted_key;

-- Create composite unique index including city_id, name, and rto_code
CREATE UNIQUE INDEX motor_rto_city_name_code_unique
ON motor_rto (city_id, "name", rto_code)
WHERE is_deleted = false;

