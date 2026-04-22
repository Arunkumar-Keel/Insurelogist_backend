CREATE INDEX "motor_make_motor_category_id_idx" ON "motor_make"("motor_category_id");

-- Drop old name-only unique index
DROP INDEX IF EXISTS motor_make_name_unique;
DROP INDEX IF EXISTS motor_make_name_isdeleted_key;
DROP INDEX IF EXISTS motor_make_name_category_isdeleted_key;

-- Create correct composite partial unique index
CREATE UNIQUE INDEX motor_make_name_category_unique
ON motor_make ("name", motor_category_id)
WHERE is_deleted = false;