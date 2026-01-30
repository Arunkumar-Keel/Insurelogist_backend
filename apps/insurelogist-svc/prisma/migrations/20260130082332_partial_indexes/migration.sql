DROP INDEX IF EXISTS rc_vehicle_unique;
CREATE UNIQUE INDEX rc_vehicle_unique
ON rc_vehicle (registration_no, engine_number, chassis_number)
WHERE is_deleted = false;

DROP INDEX IF EXISTS rc_raw_unique;
CREATE UNIQUE INDEX rc_raw_unique
ON rc_raw (registration_no)
WHERE is_deleted = false;