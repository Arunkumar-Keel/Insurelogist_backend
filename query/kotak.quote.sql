-- STEP 1 | Kotak default cover in the request (api_engine DB)
--   Customer (PERSON)    -> plan.coverages = [ CPA ]
--   Corporate (BUSINESS) -> plan.coverages = [ IMT_29 ]
--   PA cover unticked / OD-only (SAOD) -> plan.coverages = [ ]
-- Why: the selected-cover array rows 'plan.coverages[*]' REPLACE the single row, and they are coming out empty.
-- So for now we switch those 3 array rows off and use only the single row. (Selected covers like EA/NEA
-- come back in a later step, one by one.)
BEGIN;

-- 1) switch off the 3 array rows (and any old fixed CPA rows)
UPDATE field_mappings
SET is_active = false, is_deleted = true, updated_at = now()
WHERE i_registry_id     = 'bf55a922-22dc-5b90-af92-1065751d059a'     -- Kotak
  AND data_direction_id = '17af23e2-7c41-4cec-8457-5a4c3b991dbb'     -- request
  AND ( external_field_path LIKE 'plan.coverages[*]%'
     OR external_field_path LIKE 'plan.coverages[0]%' );

-- 2) the single default-cover row
INSERT INTO field_mappings
  (id, field_id, i_registry_id, api_category_id, external_field_path, data_direction_id,
   transform_fn_id, is_external_only_field, mapping_config,
   is_array_mapping, array_depth, version, is_active, is_deleted,
   created_by, updated_by, created_at, updated_at)
VALUES
  (md5('kotak-cpa-selectable')::uuid::text, NULL,
   'bf55a922-22dc-5b90-af92-1065751d059a', 'd283fa5d-2809-498a-8f13-d92085ff8288',
   'plan.coverages', '17af23e2-7c41-4cec-8457-5a4c3b991dbb', NULL, false,
   $j$
   {
     "sourceType": "CONDITIONAL_LOGIC",
     "conditions": [
       { "when": "EQUALS", "field": "policyTypeKeyName", "equals": "SAOD", "then": [] },
       { "when": "EQUALS", "field": "customerType", "equals": "Corporate",
         "then": [ { "coverageCode": "IMT_29",
                     "params": [ { "paramId": "No of Persons", "paramValue": "1" } ],
                     "risks":  [ { "limit": 0 } ] } ] },
       { "when": "EQUALS", "field": "CPACover", "equals": false, "then": [] },
       { "when": "DEFAULT",
         "then": [ { "coverageCode": "CPA",
                     "params": [ { "paramId": "Tenure", "paramValue": "1" } ],
                     "risks":  [ { "limit": 1500000 } ] } ] }
     ]
   }
   $j$::jsonb,
   false, 0, '1.0', true, false, 'system', 'system', now(), now())
ON CONFLICT (id) DO UPDATE SET
  mapping_config = EXCLUDED.mapping_config,
  is_active = true, is_deleted = false, updated_at = now();

-- 3) check: expect exactly ONE row, path = plan.coverages
SELECT external_field_path, is_active
FROM field_mappings
WHERE i_registry_id = 'bf55a922-22dc-5b90-af92-1065751d059a'
  AND data_direction_id = '17af23e2-7c41-4cec-8457-5a4c3b991dbb'
  AND external_field_path LIKE 'plan.coverages%' AND is_active AND NOT is_deleted;

COMMIT;
-- Restart orchestration-svc and api-engine-svc, then run a NEW quote.


BEGIN;

UPDATE field_mappings SET is_active=false, is_deleted=true, updated_at=now()
WHERE i_registry_id='bf55a922-22dc-5b90-af92-1065751d059a'
  AND data_direction_id='17af23e2-7c41-4cec-8457-5a4c3b991dbb'
  AND external_field_path='plan.coverages';

UPDATE field_mappings SET is_active=true, is_deleted=false, updated_at=now()
WHERE id IN (md5('kotak-cov-arr-code')::uuid::text,
             md5('kotak-cov-arr-params')::uuid::text,
             md5('kotak-cov-arr-limit')::uuid::text);

UPDATE field_mappings
SET mapping_config = $j$
{"sourceType": "CONDITIONAL_LOGIC", "conditions": [
  {"when": "EQUALS", "field": "_sourceItem", "equals": "CPA",    "then": [{"paramId": "Tenure", "paramValue": "1"}]},
  {"when": "EQUALS", "field": "_sourceItem", "equals": "IMT_29", "then": [{"paramId": "No of Persons", "paramValue": "1"}]},
  {"when": "EQUALS", "field": "_sourceItem", "equals": "IMT_28", "then": [{"paramId": "No of Persons", "paramValue": "1"}]},
  {"when": "EQUALS", "field": "_sourceItem", "equals": "PDPA",   "then": [{"paramId": "No of Persons", "paramValue": "1"}]},
  {"when": "EQUALS", "field": "_sourceItem", "equals": "UPPA",   "then": [{"paramId": "No of Persons", "paramValue": "5"}]},
  {"when": "DEFAULT", "then": []}]}$j$::jsonb,
    updated_at = now()
WHERE id = md5('kotak-cov-arr-params')::uuid::text;

COMMIT;

