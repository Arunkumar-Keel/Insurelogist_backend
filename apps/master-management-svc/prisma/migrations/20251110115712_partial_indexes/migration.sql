CREATE UNIQUE INDEX general_country_name_code_unique
ON general_country (name, code)
WHERE is_deleted = false;
