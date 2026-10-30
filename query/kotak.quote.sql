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

-- =====================================================================================
-- KOTAK COVERS: CPA (default)  +  NED_Y1  +  EA_Y1  +  BiFuel_OD_Y1   (user selects in UI)
-- Run ONE STEP AT A TIME. After each step run its VERIFY query and check the result.
--   [API DB]    = api_engine
--   [MOTOR DB]  = motor_insurer_management_local
--   [MASTER DB] = master_management_local
-- Every insert is an upsert, safe to re-run (also safe if you already ran the earlier
-- "STEP 1" that switched the array rows off - this puts them back correctly).
--
-- How it works (verified against your orchestration code):
--   * UI sends   coverages: [{id, value}]   (value = sum insured typed by the user)  + CPACover true/false
--   * backend builds the list  requestCoverageCodes = [CPA (unless CPACover=false), ...selected codes]
--   * the 3 array rows below turn that list into Kotak's plan.coverages[]
--   * NOTE: array rows REPLACE the single 'plan.coverages' row, so that single row is switched off (step 2)
--   * response: 'coverages' mapping returns each SELECTED cover with its premium -> premium breakup page
-- =====================================================================================


-- =====================================================================================
-- STEP 1  [MASTER DB]  The 3 covers must be selectable for Comprehensive / Bundle / SAOD
-- =====================================================================================
-- VERIFY ONLY (expect 3 covers x policy types, is_active true, is_deleted false)
SELECT c.name, m.policy_type_id, m.is_active, m.is_deleted
FROM general_product_coverage_map m
JOIN general_coverage c ON c.id = m.coverage_id
WHERE m.coverage_id IN ('248c8b71-9d4a-4bc8-9187-4c52d15e4994',   -- Non Electrical Accessories
                        '5e4b7f34-3660-4d37-a94d-011c3a47b819',   -- Electrical Accessories
                        '0dd736fb-2de2-46a5-8c23-9984b6ff56f6')   -- CNG/LPG kit
  AND m.is_active AND NOT m.is_deleted
ORDER BY c.name, m.policy_type_id;
-- policy types:  1a0f3c10-... = Comprehensive | bc3b72e0-... = 1+3 Bundle | 550e8400-... = SAOD | a10b1c21-... = SATP
-- If a row is missing, tell me which one and I will give you the insert.


-- =====================================================================================
-- STEP 2  [MOTOR DB]  Kotak insurer coverages + maps for the 3 covers
-- =====================================================================================
INSERT INTO insurer_coverage
  (id, g_insurer_id, g_coverage_id, name, code, g_coverage_type_id, is_active, is_deleted,
   created_by, updated_by, created_at, updated_at)
VALUES
  (md5('kotak-ins-cov-NED_Y1')::uuid::text, '6c9f2bdb-d891-48d1-ab63-3ae95acdcca9', '248c8b71-9d4a-4bc8-9187-4c52d15e4994',
   'Non Electrical Accessories', 'NED_Y1', 'd9c82c43-a30a-4d5e-a5e2-264b294458ef', true, false, 'system', 'system', now(), now()),
  (md5('kotak-ins-cov-EA_Y1')::uuid::text, '6c9f2bdb-d891-48d1-ab63-3ae95acdcca9', '5e4b7f34-3660-4d37-a94d-011c3a47b819',
   'Electrical Accessories', 'EA_Y1', 'd9c82c43-a30a-4d5e-a5e2-264b294458ef', true, false, 'system', 'system', now(), now()),
  (md5('kotak-ins-cov-BiFuel_OD_Y1')::uuid::text, '6c9f2bdb-d891-48d1-ab63-3ae95acdcca9', '0dd736fb-2de2-46a5-8c23-9984b6ff56f6',
   'CNG/LPG External Kit', 'BiFuel_OD_Y1', '4b2ed49f-dc7a-4e5a-9197-2bd9b13c11cf', true, false, 'system', 'system', now(), now())
ON CONFLICT (id) DO UPDATE SET
  name = EXCLUDED.name, code = EXCLUDED.code, g_coverage_id = EXCLUDED.g_coverage_id,
  g_coverage_type_id = EXCLUDED.g_coverage_type_id, is_active = true, is_deleted = false, updated_at = now();

INSERT INTO insurer_coverage_map
  (id, g_product_id, g_policy_type_id, i_coverage_id, is_active, is_deleted,
   created_by, updated_by, created_at, updated_at)
SELECT md5('kotak-icov-map-' || c.code || '-' || left(p.pt, 8))::uuid::text,
       '683ce302-7eae-404c-ae21-21059d07a283', p.pt,
       md5('kotak-ins-cov-' || c.code)::uuid::text, true, false, 'system', 'system', now(), now()
FROM (VALUES ('NED_Y1'), ('EA_Y1'), ('BiFuel_OD_Y1')) AS c(code)
CROSS JOIN (VALUES ('1a0f3c10-1a1a-4f01-9a11-001a2b3c1011'),    -- Comprehensive
                   ('bc3b72e0-1362-4ae6-abda-0e8419738a45'),    -- 1+3 Bundle
                   ('550e8400-e29b-41d4-a716-446655440000')     -- SAOD
           ) AS p(pt)
ON CONFLICT (id) DO UPDATE SET is_active = true, is_deleted = false, updated_at = now();

-- VERIFY (expect 3 coverages, 9 maps)
SELECT (SELECT count(*) FROM insurer_coverage
         WHERE g_insurer_id = '6c9f2bdb-d891-48d1-ab63-3ae95acdcca9' AND is_active AND NOT is_deleted
           AND code IN ('NED_Y1','EA_Y1','BiFuel_OD_Y1')) AS coverages,
       (SELECT count(*) FROM insurer_coverage_map m
         JOIN insurer_coverage i ON i.id = m.i_coverage_id
         WHERE i.code IN ('NED_Y1','EA_Y1','BiFuel_OD_Y1') AND i.g_insurer_id = '6c9f2bdb-d891-48d1-ab63-3ae95acdcca9'
           AND m.is_active AND NOT m.is_deleted
           AND m.g_policy_type_id IN ('1a0f3c10-1a1a-4f01-9a11-001a2b3c1011','bc3b72e0-1362-4ae6-abda-0e8419738a45','550e8400-e29b-41d4-a716-446655440000')) AS maps;


-- =====================================================================================
-- STEP 3  [API DB]  Switch OFF the single 'plan.coverages' row and the old fixed rows
--         (array rows replace it anyway; CPA now comes from the array = backend default)
-- =====================================================================================
UPDATE field_mappings
SET is_active = false, is_deleted = true, updated_at = now()
WHERE i_registry_id     = 'bf55a922-22dc-5b90-af92-1065751d059a'     -- Kotak
  AND data_direction_id = '17af23e2-7c41-4cec-8457-5a4c3b991dbb'     -- request
  AND ( external_field_path = 'plan.coverages'
     OR external_field_path LIKE 'plan.coverages[0]%' );

-- VERIFY (expect 0 rows)
SELECT external_field_path, is_active FROM field_mappings
WHERE i_registry_id = 'bf55a922-22dc-5b90-af92-1065751d059a'
  AND data_direction_id = '17af23e2-7c41-4cec-8457-5a4c3b991dbb'
  AND (external_field_path = 'plan.coverages' OR external_field_path LIKE 'plan.coverages[0]%')
  AND is_active AND NOT is_deleted;


-- =====================================================================================
-- STEP 4  [API DB]  The 3 array rows  (coverageCode / params / limit)
--   CPA            -> limit 1500000, Tenure 1
--   IMT_29         -> Corporate customers (backend adds it instead of CPA)
--   NED_Y1 / EA_Y1 / BiFuel_OD_Y1 -> limit = the amount the user typed for that cover
--   UPPA / PDPA / IMT_28 kept as in your earlier step 91
-- =====================================================================================
INSERT INTO field_mappings
  (id, field_id, i_registry_id, api_category_id, external_field_path, data_direction_id,
   transform_fn_id, is_external_only_field, mapping_config,
   is_array_mapping, array_depth, array_metadata, version, is_active, is_deleted,
   created_by, updated_by, created_at, updated_at)
VALUES
  (md5('kotak-cov-arr-code')::uuid::text, NULL,
   'bf55a922-22dc-5b90-af92-1065751d059a', 'd283fa5d-2809-498a-8f13-d92085ff8288',
   'plan.coverages[*].coverageCode', '17af23e2-7c41-4cec-8457-5a4c3b991dbb', NULL, false,
   $j$ {"sourceType": "USER_INPUT", "sourcePath": "_sourceItem"} $j$::jsonb,
   true, 1,
   $j$ {"iterationType": "FLAT", "genericArrayPath": "requestCoverageCodes", "externalArrayPath": "plan.coverages"} $j$::jsonb,
   '1.0', true, false, 'system', 'system', now(), now()),

  (md5('kotak-cov-arr-params')::uuid::text, NULL,
   'bf55a922-22dc-5b90-af92-1065751d059a', 'd283fa5d-2809-498a-8f13-d92085ff8288',
   'plan.coverages[*].params', '17af23e2-7c41-4cec-8457-5a4c3b991dbb', NULL, false,
   $j$
   {"sourceType": "CONDITIONAL_LOGIC", "conditions": [
     {"when": "EQUALS", "field": "_sourceItem", "equals": "CPA",    "then": [{"paramId": "Tenure", "paramValue": "1"}]},
     {"when": "EQUALS", "field": "_sourceItem", "equals": "EA_Y1",  "then": [{"paramId": "Tenure", "paramValue": "1"}]},
     {"when": "EQUALS", "field": "_sourceItem", "equals": "IMT_29", "then": [{"paramId": "No of Persons", "paramValue": "1"}]},
     {"when": "EQUALS", "field": "_sourceItem", "equals": "IMT_28", "then": [{"paramId": "No of Persons", "paramValue": "1"}]},
     {"when": "EQUALS", "field": "_sourceItem", "equals": "PDPA",   "then": [{"paramId": "No of Persons", "paramValue": "1"}]},
     {"when": "EQUALS", "field": "_sourceItem", "equals": "UPPA",   "then": [{"paramId": "No of Persons", "paramValue": "5"}]},
     {"when": "DEFAULT", "then": []}]}
   $j$::jsonb,
   true, 1,
   $j$ {"iterationType": "FLAT", "genericArrayPath": "requestCoverageCodes", "externalArrayPath": "plan.coverages"} $j$::jsonb,
   '1.0', true, false, 'system', 'system', now(), now()),

  (md5('kotak-cov-arr-limit')::uuid::text, NULL,
   'bf55a922-22dc-5b90-af92-1065751d059a', 'd283fa5d-2809-498a-8f13-d92085ff8288',
   'plan.coverages[*].risks[0].limit', '17af23e2-7c41-4cec-8457-5a4c3b991dbb', NULL, false,
   $j$
   {"sourceType": "CONDITIONAL_LOGIC", "conditions": [
     {"when": "EQUALS", "field": "_sourceItem", "equals": "CPA",    "then": 1500000},
     {"when": "EQUALS", "field": "_sourceItem", "equals": "IMT_29", "then": 0},
     {"when": "EQUALS", "field": "_sourceItem", "equals": "IMT_28", "then": 0},
     {"when": "EQUALS", "field": "_sourceItem", "equals": "NED_Y1",
      "then": {"sourceType": "ARRAY_FILTER", "arrayPath": "coverages", "filters": {"id": "248c8b71-9d4a-4bc8-9187-4c52d15e4994"}, "returnField": "value", "transformFn": {"type": "currency_to_number", "decimals": 0}}},
     {"when": "EQUALS", "field": "_sourceItem", "equals": "EA_Y1",
      "then": {"sourceType": "ARRAY_FILTER", "arrayPath": "coverages", "filters": {"id": "5e4b7f34-3660-4d37-a94d-011c3a47b819"}, "returnField": "value", "transformFn": {"type": "currency_to_number", "decimals": 0}}},
     {"when": "EQUALS", "field": "_sourceItem", "equals": "BiFuel_OD_Y1",
      "then": {"sourceType": "ARRAY_FILTER", "arrayPath": "coverages", "filters": {"id": "0dd736fb-2de2-46a5-8c23-9984b6ff56f6"}, "returnField": "value", "transformFn": {"type": "currency_to_number", "decimals": 0}}},
     {"when": "EQUALS", "field": "_sourceItem", "equals": "UPPA",
      "then": {"sourceType": "ARRAY_FILTER", "arrayPath": "coverages", "filters": {"id": "61986aea-99f9-4ce0-903c-38a11de0c108"}, "returnField": "value", "transformFn": {"type": "currency_to_number", "decimals": 0}}},
     {"when": "EQUALS", "field": "_sourceItem", "equals": "PDPA",
      "then": {"sourceType": "ARRAY_FILTER", "arrayPath": "coverages", "filters": {"id": "7028e1e0-60c3-46c2-8d7e-4f3b300b332d"}, "returnField": "value", "transformFn": {"type": "currency_to_number", "decimals": 0}}},
     {"when": "DEFAULT", "then": 0}]}
   $j$::jsonb,
   true, 1,
   $j$ {"iterationType": "FLAT", "genericArrayPath": "requestCoverageCodes", "externalArrayPath": "plan.coverages"} $j$::jsonb,
   '1.0', true, false, 'system', 'system', now(), now())
ON CONFLICT (id) DO UPDATE SET
  external_field_path = EXCLUDED.external_field_path,
  mapping_config      = EXCLUDED.mapping_config,
  is_array_mapping    = true, array_depth = 1,
  array_metadata      = EXCLUDED.array_metadata,
  is_active = true, is_deleted = false, updated_at = now();

-- VERIFY (expect exactly 3 rows, all active)
SELECT external_field_path, is_active, is_array_mapping
FROM field_mappings
WHERE i_registry_id = 'bf55a922-22dc-5b90-af92-1065751d059a'
  AND data_direction_id = '17af23e2-7c41-4cec-8457-5a4c3b991dbb'
  AND external_field_path LIKE 'plan.coverages%' AND is_active AND NOT is_deleted
ORDER BY 1;


-- =====================================================================================
-- STEP 5  [API DB]  Premium breakup: show each SELECTED cover with its premium
--   (selected covers show with their id, so the UI ticks them; CPA / CNG-TP line show when premium > 0)
-- =====================================================================================
UPDATE field_mappings
SET mapping_config = jsonb_build_object(
      'sourceType', 'COMPUTED_FIELD',
      'formula', 'buildAddonsArray',
      'addonFields', (
        SELECT jsonb_agg(
          CASE WHEN v.id IS NULL
            THEN jsonb_build_object(
                   'name', v.name,
                   'resolver', jsonb_build_object(
                     'sourceType', 'ARRAY_FILTER', 'arrayPath', 'plans.coverages',
                     'filters', jsonb_build_object('coverageCode', v.code),
                     'returnField', 'netPremium',
                     'transformFn', jsonb_build_object('type', 'currency_to_number', 'decimals', 0)))
            ELSE jsonb_build_object(
                   'id', v.id, 'name', v.name,
                   'resolver', jsonb_build_object(
                     'sourceType', 'ARRAY_FILTER', 'arrayPath', 'plans.coverages',
                     'filters', jsonb_build_object('coverageCode', v.code),
                     'returnField', 'netPremium',
                     'transformFn', jsonb_build_object('type', 'currency_to_number', 'decimals', 0)))
          END ORDER BY v.ord)
        FROM (VALUES
          (1, NULL,                                   'Owner-Driver PA Cover (CPA)',    'CPA'),
          (2, NULL,                                   'Legal Liability to Employee',    'IMT_29'),
          (3, '248c8b71-9d4a-4bc8-9187-4c52d15e4994', 'Non Electrical Accessories',     'NED_Y1'),
          (4, '5e4b7f34-3660-4d37-a94d-011c3a47b819', 'Electrical Accessories',         'EA_Y1'),
          (5, '0dd736fb-2de2-46a5-8c23-9984b6ff56f6', 'CNG/LPG Kit - Own Damage',       'BiFuel_OD_Y1'),
          (6, NULL,                                   'CNG/LPG Kit - Third Party',      'BiFuel_TP'),
          (7, '61986aea-99f9-4ce0-903c-38a11de0c108', 'Unnamed Passenger Cover',        'UPPA'),
          (8, '7028e1e0-60c3-46c2-8d7e-4f3b300b332d', 'PA for Paid Driver',             'PDPA'),
          (9, 'ca8ec081-1699-42c7-9f80-8840631f152e', 'Legal Liability to Paid Driver', 'IMT_28')
        ) AS v(ord, id, name, code)
      )
    ),
    is_active = true, is_deleted = false, updated_at = now()
WHERE id = 'fba67997-90a4-529f-8a85-3d1e4e55538e';   -- Kotak response "coverages"

-- VERIFY (expect 9 coverage fields; first = CPA)
SELECT jsonb_array_length(mapping_config->'addonFields') AS coverage_fields,
       mapping_config->'addonFields'->0->>'name' AS first_cover
FROM field_mappings WHERE id = 'fba67997-90a4-529f-8a85-3d1e4e55538e';

-- >>> After step 5: RESTART orchestration-svc and api-engine-svc, then run a NEW quote.