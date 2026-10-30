INSERT INTO api_engine_key_value_store
  (id, category_id, key_name, code, parent_key_id, is_active, is_deleted,
   created_by, updated_by, created_at, updated_at)
VALUES
  (md5('kotak-ckyc-auth-type')::uuid::text,
   'ef8a0c48-46d2-4d77-a964-054b4dcf7385',
   'Kotak CKYC AES', 'KOTAK_CKYC_AES', NULL, true, false,
   'system', 'system', now(), now())
ON CONFLICT (id) DO UPDATE SET
  key_name = EXCLUDED.key_name, code = EXCLUDED.code,
  is_active = true, is_deleted = false, updated_at = now();

  INSERT INTO api_registry
  (id, i_registry_id, name, code, g_product_id, g_sub_product_id, variant_id, description,
   api_status_id, is_active, is_deleted, created_by, updated_by, created_at, updated_at)
VALUES
  (md5('api_registry:KOTAK_CKYC')::uuid::text,
   'bf55a922-22dc-5b90-af92-1065751d059a',
   'Kotak Motor CKYC', 'KOTAK_CKYC',
   '683ce302-7eae-404c-ae21-21059d07a283', NULL, NULL,
   'Zurich Kotak CKYC Search + Status (AES encrypted)',
   'a46a7b1c-e5b9-49ca-9832-08da7c80574b',
   true, false, 'system', 'system', now(), now())
ON CONFLICT (id) DO UPDATE SET
  name = EXCLUDED.name, description = EXCLUDED.description,
  is_active = true, is_deleted = false, updated_at = now();


  INSERT INTO api_endpoints
  (id, api_registry_id, environment_id, endpoint_url, protocol_id, auth_type_id, auth_config,
   timeout_ms, is_active, is_deleted, created_by, updated_by, created_at, updated_at)
VALUES
  (md5('api_endpoint:KOTAK_CKYC_SEARCH')::uuid::text,
   md5('api_registry:KOTAK_CKYC')::uuid::text,
   '1f61604e-26d2-41ad-806f-41361b4f4cc5',
   'https://orbit.zurichkotak.com/v1/nebula85-uat',
   '8a63859b-d0d1-4ae9-a35a-8441cf5d3406',
   md5('kotak-ckyc-auth-type')::uuid::text,
   $j$
   { "kotakCkyc": {
       "loginId": "3224530000",
       "tokenPassword": "Everguard@123",
       "clientSecret": "aNLCNDpI48PPP7I7Pk7wrYilZQZskMoN",
       "tokenUrl": "https://uatbposapi.zurichkotak.com/BPOS_USER_SERVICE/wsUserManagementServices.svc/Fn_Get_Service_Access_Token_For_User",
       "apiKey": "ohm8BfnH553WGHO7EZyFd6WR1H6xqUEC893AWWpF",
       "callbackUrl": "http://localhost:3001/api/v1/webhook/KOTAK/kyc/callback",
       "injectCallback": true,
       "encryptBody": true,
       "tokenTtlSeconds": 600 } }
   $j$::jsonb,
   60000, true, false, 'system', 'system', now(), now()),
 
  (md5('api_endpoint:KOTAK_CKYC_STATUS')::uuid::text,
   md5('api_registry:KOTAK_CKYC')::uuid::text,
   '1f61604e-26d2-41ad-806f-41361b4f4cc5',
   'https://orbit.zurichkotak.com/v1/nebula87-uat',
   '8a63859b-d0d1-4ae9-a35a-8441cf5d3406',
   md5('kotak-ckyc-auth-type')::uuid::text,
   $j$
   { "kotakCkyc": {
       "loginId": "3224530000",
       "tokenPassword": "Everguard@123",
       "clientSecret": "aNLCNDpI48PPP7I7Pk7wrYilZQZskMoN",
       "tokenUrl": "https://uatbposapi.zurichkotak.com/BPOS_USER_SERVICE/wsUserManagementServices.svc/Fn_Get_Service_Access_Token_For_User",
       "apiKey": "rxU3uGnK7I1Ow4AEd7r1K9mi5xCnvpJM2KaGePNR",
       "encryptBody": false,
       "tokenTtlSeconds": 600 } }
   $j$::jsonb,
   60000, true, false, 'system', 'system', now(), now())
ON CONFLICT (id) DO UPDATE SET
  endpoint_url = EXCLUDED.endpoint_url, auth_type_id = EXCLUDED.auth_type_id,
  auth_config = EXCLUDED.auth_config, timeout_ms = EXCLUDED.timeout_ms,
  is_active = true, is_deleted = false, updated_at = now();

  INSERT INTO api_operations
  (id, api_registry_id, api_endpoint_id, operation_code, api_category_id, protocol_id,
   http_method_id, path_template, request_schema_id, response_schema_id, headers_config,
   version, requires_encryption, is_active, is_deleted, created_by, updated_by, created_at, updated_at)
VALUES
  (md5('api_operation:KOTAK_CKYC_SEARCH')::uuid::text,
   md5('api_registry:KOTAK_CKYC')::uuid::text,
   md5('api_endpoint:KOTAK_CKYC_SEARCH')::uuid::text,
   'KOTAK_CKYC_SEARCH', '2a51ba57-0a91-4b08-a4b1-6baeac70605f',
   '8a63859b-d0d1-4ae9-a35a-8441cf5d3406', 'e7c274fe-8eaf-4e16-a6cf-7f5353749b3f',
   NULL, NULL, NULL, '{"Content-Type":"application/json"}'::jsonb,
   '1.0', false, true, false, 'system', 'system', now(), now()),
  (md5('api_operation:KOTAK_CKYC_STATUS')::uuid::text,
   md5('api_registry:KOTAK_CKYC')::uuid::text,
   md5('api_endpoint:KOTAK_CKYC_STATUS')::uuid::text,
   'KOTAK_CKYC_STATUS', 'f6d3f66d-a74b-437e-9cca-f31e38a757ca',
   '8a63859b-d0d1-4ae9-a35a-8441cf5d3406', 'e7c274fe-8eaf-4e16-a6cf-7f5353749b3f',
   NULL, NULL, NULL, '{"Content-Type":"application/json"}'::jsonb,
   '1.0', false, true, false, 'system', 'system', now(), now())
ON CONFLICT (id) DO UPDATE SET
  api_endpoint_id = EXCLUDED.api_endpoint_id, api_category_id = EXCLUDED.api_category_id,
  headers_config = EXCLUDED.headers_config, requires_encryption = false,
  is_active = true, is_deleted = false, updated_at = now();


  INSERT INTO field_mappings
  (id, field_id, i_registry_id, api_category_id, external_field_path, data_direction_id,
   transform_fn_id, is_external_only_field, mapping_config, is_array_mapping, array_depth,
   version, is_active, is_deleted, created_by, updated_by, created_at, updated_at)
SELECT md5('kotak-ckyc-req-' || x.path)::uuid::text, NULL,
       'bf55a922-22dc-5b90-af92-1065751d059a', '2a51ba57-0a91-4b08-a4b1-6baeac70605f',
       x.path, '17af23e2-7c41-4cec-8457-5a4c3b991dbb', NULL, false, x.cfg::jsonb,
       false, 0, '1.0', true, false, 'system', 'system', now(), now()
FROM (VALUES
  ('InputIdNo',          '{"sourceType":"USER_INPUT","sourcePath":"panNo"}'),
  ('InputIdType',        '{"sourceType":"STATIC_VALUE","value":"C"}'),
  ('DateOfBirth',        '{"sourceType":"USER_INPUT","sourcePath":"dob","transformFn":{"type":"date_format","format":"DD-MM-YYYY"}}'),
  ('CustMobileNum',      '{"sourceType":"USER_INPUT","sourcePath":"mobileNo"}'),
  ('CustEmailId',        '{"sourceType":"STATIC_VALUE","value":""}'),
  ('GetRecordType',      '{"sourceType":"STATIC_VALUE","value":"IND"}'),
  ('IsConsentFlag',      '{"sourceType":"STATIC_VALUE","value":true}'),
  ('SourceApplication',  '{"sourceType":"STATIC_VALUE","value":"BPOS"}'),
  ('ApplicationRefNumber','{"sourceType":"INTERNAL_GENERATION","generationType":"UUID_V4"}'),
  ('ApplicationFormNo',  '{"sourceType":"STATIC_VALUE","value":""}'),
  ('TokenId',            '{"sourceType":"STATIC_VALUE","value":""}'),
  ('FirstName',          '{"sourceType":"STATIC_VALUE","value":""}'),
  ('MiddleName',         '{"sourceType":"STATIC_VALUE","value":""}'),
  ('LastName',           '{"sourceType":"STATIC_VALUE","value":""}'),
  ('Gender',             '{"sourceType":"STATIC_VALUE","value":""}'),
  ('APITag',             '{"sourceType":"STATIC_VALUE","value":""}'),
  ('KYCNumber',          '{"sourceType":"STATIC_VALUE","value":""}'),
  ('Pincode',            '{"sourceType":"STATIC_VALUE","value":""}'),
  ('BirthYear',          '{"sourceType":"STATIC_VALUE","value":""}'),
  ('CustomerId',         '{"sourceType":"STATIC_VALUE","value":""}'),
  ('ProposalNumber',     '{"sourceType":"STATIC_VALUE","value":""}')
) AS x(path, cfg)
ON CONFLICT (id) DO UPDATE SET
  mapping_config = EXCLUDED.mapping_config, is_active = true, is_deleted = false, updated_at = now();


  INSERT INTO field_mappings
  (id, field_id, i_registry_id, api_category_id, external_field_path, data_direction_id,
   transform_fn_id, is_external_only_field, mapping_config, is_array_mapping, array_depth,
   version, is_active, is_deleted, created_by, updated_by, created_at, updated_at)
VALUES
  (md5('kotak-ckyc-status-req-TokenId')::uuid::text, NULL,
   'bf55a922-22dc-5b90-af92-1065751d059a', 'f6d3f66d-a74b-437e-9cca-f31e38a757ca',
   'TokenId', '17af23e2-7c41-4cec-8457-5a4c3b991dbb', NULL, false,
   '{"sourceType":"USER_INPUT","sourcePath":"TokenId"}'::jsonb,
   false, 0, '1.0', true, false, 'system', 'system', now(), now())
ON CONFLICT (id) DO UPDATE SET
  mapping_config = EXCLUDED.mapping_config, is_active = true, is_deleted = false, updated_at = now();


  INSERT INTO field_mappings
  (id, field_id, i_registry_id, api_category_id, external_field_path, data_direction_id,
   transform_fn_id, is_external_only_field, mapping_config, is_array_mapping, array_depth,
   version, is_active, is_deleted, created_by, updated_by, created_at, updated_at)
VALUES
  (md5('kotak-ckyc-search-res-TokenId')::uuid::text, NULL,
   'bf55a922-22dc-5b90-af92-1065751d059a', '2a51ba57-0a91-4b08-a4b1-6baeac70605f',
   'TokenId', 'f964791f-e795-41f2-8ca9-2635bd2b1c80', NULL, false,
   '{"sourceType":"USER_INPUT","sourcePath":"TokenId"}'::jsonb,
   false, 0, '1.0', true, false, 'system', 'system', now(), now())
ON CONFLICT (id) DO UPDATE SET
  mapping_config = EXCLUDED.mapping_config, is_active = true, is_deleted = false, updated_at = now();
 


INSERT INTO workflow_steps
  (id, workflow_dictionary_id, step_code, step_name, step_type_id, step_order, is_parallel,
   is_optional, config, is_active, is_deleted, created_by, updated_by, created_at, updated_at)
VALUES
  (md5('wf_step:KOTAK_CKYC_SEARCH')::uuid::text,
   '5c9fadd1-5ab3-465e-85c5-6613b781e970', 'KOTAK_CKYC_SEARCH', 'Kotak CKYC Search',
   '9a1b2c44-4d11-4b0b-a111-3eab90102021', 1, false, false,
   $j$ { "persistFields": [ { "from": "TokenId", "to": "TokenId" } ] } $j$::jsonb,
   true, false, 'system', 'system', now(), now()),
  (md5('wf_step:KOTAK_CKYC_STATUS')::uuid::text,
   '5c9fadd1-5ab3-465e-85c5-6613b781e970', 'KOTAK_CKYC_STATUS', 'Kotak CKYC Status',
   '9a1b2c44-4d11-4b0b-a111-3eab90102021', 2, false, false, NULL,
   true, false, 'system', 'system', now(), now())
ON CONFLICT (id) DO UPDATE SET
  step_name = EXCLUDED.step_name, config = EXCLUDED.config, step_order = EXCLUDED.step_order,
  is_active = true, is_deleted = false, updated_at = now();


  INSERT INTO workflow_bindings
  (id, workflow_step_id, binding_type_id, binding_id, environment_id,
   is_active, is_deleted, created_by, updated_by, created_at, updated_at)
VALUES
  (md5('wf_binding:KOTAK_CKYC_SEARCH')::uuid::text,
   md5('wf_step:KOTAK_CKYC_SEARCH')::uuid::text,
   'a1c9b001-1f55-4f12-9a21-5aef10204041',
   md5('api_operation:KOTAK_CKYC_SEARCH')::uuid::text,
   '18bbb0bb-828f-4bed-9d3e-cf9d1fb4d8bd', true, false, 'system', 'system', now(), now()),
  (md5('wf_binding:KOTAK_CKYC_STATUS')::uuid::text,
   md5('wf_step:KOTAK_CKYC_STATUS')::uuid::text,
   'a1c9b001-1f55-4f12-9a21-5aef10204041',
   md5('api_operation:KOTAK_CKYC_STATUS')::uuid::text,
   '18bbb0bb-828f-4bed-9d3e-cf9d1fb4d8bd', true, false, 'system', 'system', now(), now())
ON CONFLICT (id) DO UPDATE SET
  binding_id = EXCLUDED.binding_id, is_active = true, is_deleted = false, updated_at = now();


  INSERT INTO insurer_workflow_config
  (id, i_registry_id, workflow_id, workflow_step_id, is_active, is_deleted,
   created_by, updated_by, created_at, updated_at)
VALUES
  (md5('iwc:KOTAK_CKYC_SEARCH')::uuid::text, 'bf55a922-22dc-5b90-af92-1065751d059a',
   '5c9fadd1-5ab3-465e-85c5-6613b781e970', md5('wf_step:KOTAK_CKYC_SEARCH')::uuid::text,
   true, false, 'system', 'system', now(), now()),
  (md5('iwc:KOTAK_CKYC_STATUS')::uuid::text, 'bf55a922-22dc-5b90-af92-1065751d059a',
   '5c9fadd1-5ab3-465e-85c5-6613b781e970', md5('wf_step:KOTAK_CKYC_STATUS')::uuid::text,
   true, false, 'system', 'system', now(), now())
ON CONFLICT (id) DO UPDATE SET
  workflow_step_id = EXCLUDED.workflow_step_id, is_active = true, is_deleted = false, updated_at = now();
 

  INSERT INTO field_mappings (id, field_id, i_registry_id, api_category_id, external_field_path,
   data_direction_id, transform_fn_id, is_external_only_field, mapping_config, is_array_mapping,
   array_depth, version, is_active, is_deleted, created_by, updated_by, created_at, updated_at)
 VALUES
  (md5('kotak-ckyc-status-res-proccessStatus')::uuid::text, NULL,
   'bf55a922-22dc-5b90-af92-1065751d059a', 'f6d3f66d-a74b-437e-9cca-f31e38a757ca',
   'proccessStatus', 'f964791f-e795-41f2-8ca9-2635bd2b1c80', NULL, false,
  '{"sourceType":"CONDITIONAL_LOGIC","conditions":[
       {"when":"EQUALS","field":"vStatus","equals":"Failed","then":"SUCCESS"},
       {"when":"DEFAULT","then":"FAILED"}]}'::jsonb,
   false,0,'1.0',true,false,'system','system',now(),now()),
  (md5('kotak-ckyc-status-res-ovd')::uuid::text, NULL,
  'bf55a922-22dc-5b90-af92-1065751d059a', 'f6d3f66d-a74b-437e-9cca-f31e38a757ca',
   'ovd', 'f964791f-e795-41f2-8ca9-2635bd2b1c80', NULL, false,
  '{"sourceType":"CONDITIONAL_LOGIC","conditions":[
       {"when":"EQUALS","field":"vStatus","equals":"Success","then":false},
       {"when":"DEFAULT","then":true}]}'::jsonb,
   false,0,'1.0',true,false,'system','system',now(),now());
 
 DELETE FROM workflow_step_instances WHERE workflow_step_id IN (SELECT id FROM workflow_steps WHERE step_code LIKE 'KOTAK_CKYC%');
DELETE FROM insurer_workflow_config WHERE workflow_step_id IN (SELECT id FROM workflow_steps WHERE step_code LIKE 'KOTAK_CKYC%');
DELETE FROM workflow_bindings       WHERE workflow_step_id IN (SELECT id FROM workflow_steps WHERE step_code LIKE 'KOTAK_CKYC%');
DELETE FROM workflow_steps          WHERE step_code LIKE 'KOTAK_CKYC%';


DELETE FROM field_mappings
  WHERE i_registry_id = 'bf55a922-22dc-5b90-af92-1065751d059a'
    AND api_category_id IN (SELECT id FROM api_engine_key_value_store WHERE code IN ('CKYC','CKYC_VERIFY','CKYC TOKEN'));
DELETE FROM api_operations WHERE operation_code LIKE 'KOTAK_CKYC%';
DELETE FROM api_endpoints  WHERE api_registry_id IN (SELECT id FROM api_registry WHERE code = 'KOTAK_CKYC');
DELETE FROM api_registry   WHERE code = 'KOTAK_CKYC';
DELETE FROM api_engine_key_value_store WHERE code IN ('CKYC_AES_CBC','KOTAK_CKYC_AES');


-- ============================================================================
-- Kotak CKYC  -  PART 1 of 2  -  run in the  api_engine  DATABASE
-- Matches the code in YOUR project: kotak-ckyc-crypto.ts + http-client.service.ts
--   auth type code  : KOTAK_CKYC_AES
--   endpoint config : auth_config.kotakCkyc  (+ tokenSource ENV for the x-api-key header)
--
-- HOW TO RUN: select ONE block (from its "BLOCK" line to its ";"), press F5, read the
-- message.  Never run the whole file.  There is no DELETE anywhere in this file.
-- Every insert is safe to run twice (NOT EXISTS on the row id).
-- ============================================================================


-- ===== BLOCK A0 : PRE-FLIGHT (read-only).  Every row must show OK. ==========
SELECT item, n AS found, expect,
       CASE WHEN n = expect THEN 'OK' ELSE '<<< FIX BEFORE CONTINUING' END AS result
FROM (
  SELECT 'REF quote endpoint'  AS item, count(*) AS n, 1 AS expect FROM api_endpoints  WHERE id = '7cceb9fd-411a-5fb7-856b-df2ad90fa10c'
  UNION ALL SELECT 'REF quote operation',        count(*), 1 FROM api_operations WHERE id = '38a41e48-a489-5a79-bfa5-e729570f4e1b'
  UNION ALL SELECT 'REF request mapping',        count(*), 1 FROM field_mappings WHERE id = '9f2600ea-885d-5a3e-8f80-15bfd04721c6'
  UNION ALL SELECT 'REF response mapping',       count(*), 1 FROM field_mappings WHERE id = '761ac6d0-32c9-5f95-a149-aad1328edeb6'
  UNION ALL SELECT 'REF OAUTH2 auth type',       count(*), 1 FROM api_engine_key_value_store WHERE id = '47c63b24-4ffb-47fb-a562-9d2b0cce6041'
  UNION ALL SELECT 'REF registry KOTAK_QUOTE',   count(*), 1 FROM api_registry WHERE code = 'KOTAK_QUOTE'
  UNION ALL SELECT 'category CKYC (search)',     count(*), 1 FROM api_engine_key_value_store WHERE code = 'CKYC' AND is_deleted = false
  UNION ALL SELECT 'category CKYC_VERIFY',       count(*), 1 FROM api_engine_key_value_store WHERE code = 'CKYC_VERIFY' AND is_deleted = false
  UNION ALL SELECT 'LEFTOVER registry',          count(*), 0 FROM api_registry WHERE code = 'KOTAK_CKYC'
  UNION ALL SELECT 'LEFTOVER operations',        count(*), 0 FROM api_operations WHERE operation_code LIKE 'KOTAK_CKYC%'
  UNION ALL SELECT 'LEFTOVER orbit endpoints',   count(*), 0 FROM api_endpoints WHERE endpoint_url LIKE '%orbit.zurichkotak.com%'
  UNION ALL SELECT 'LEFTOVER auth types',        count(*), 0 FROM api_engine_key_value_store WHERE code IN ('KOTAK_CKYC_AES', 'CKYC_AES_CBC')
) t;


-- ===== BLOCK A1 : auth type  KOTAK_CKYC_AES  (expect INSERT 0 1) ============
INSERT INTO api_engine_key_value_store
  (id, category_id, key_name, code, parent_key_id, metadata,
   is_active, is_deleted, created_by, updated_by, created_at, updated_at)
SELECT
  md5('ckyc:auth-type')::uuid::text,
  category_id,
  'KOTAK_CKYC_AES',
  'KOTAK_CKYC_AES',
  NULL, NULL,
  true, false, 'system', 'system', now(), now()
FROM api_engine_key_value_store
WHERE id = '47c63b24-4ffb-47fb-a562-9d2b0cce6041'
  AND NOT EXISTS (SELECT 1 FROM api_engine_key_value_store WHERE code = 'KOTAK_CKYC_AES' AND is_deleted = false);


-- ===== BLOCK A2 : api registry  KOTAK_CKYC  (expect INSERT 0 1) =============
INSERT INTO api_registry
  (id, i_registry_id, name, code, g_product_id, g_sub_product_id, variant_id,
   description, api_status_id, is_active, is_deleted,
   created_by, updated_by, created_at, updated_at)
SELECT
  md5('ckyc:registry')::uuid::text,
  i_registry_id,
  'Kotak Motor CKYC',
  'KOTAK_CKYC',
  g_product_id, NULL, NULL,
  'Zurich Kotak CKYC search (AES encrypted, UAT)',
  api_status_id,
  true, false, 'system', 'system', now(), now()
FROM api_registry
WHERE code = 'KOTAK_QUOTE'
  AND NOT EXISTS (SELECT 1 FROM api_registry WHERE code = 'KOTAK_CKYC');


-- ===== BLOCK A3 : search endpoint  (expect INSERT 0 1) ======================
-- Secrets are NOT stored here.  The x-api-key comes from env KOTAK_CKYC_API_KEY
-- (tokenSource ENV).  Login id / password / client secret come from env too.
INSERT INTO api_endpoints
  (id, api_registry_id, environment_id, endpoint_url, protocol_id, auth_type_id,
   auth_config, timeout_ms, is_active, is_deleted,
   created_by, updated_by, created_at, updated_at)
SELECT
  md5('ckyc:ep:search')::uuid::text,
  (SELECT id FROM api_registry WHERE code = 'KOTAK_CKYC'),
  q.environment_id,
  'https://orbit.zurichkotak.com/v1/nebula85-uat',
  q.protocol_id,
  (SELECT id FROM api_engine_key_value_store WHERE code = 'KOTAK_CKYC_AES' AND is_deleted = false LIMIT 1),
  $json${
    "tokenSource": "ENV",
    "envKey": "KOTAK_CKYC_API_KEY",
    "headerName": "x-api-key",
    "kotakCkyc": {
      "tokenUrl": "https://uatbposapi.zurichkotak.com/BPOS_USER_SERVICE/wsUserManagementServices.svc/Fn_Get_Service_Access_Token_For_User",
      "encryptBody": true,
      "tokenTtlSeconds": 600
    }
  }$json$::jsonb,
  30000, true, false, 'system', 'system', now(), now()
FROM api_endpoints q
WHERE q.id = '7cceb9fd-411a-5fb7-856b-df2ad90fa10c'
  AND (SELECT id FROM api_registry WHERE code = 'KOTAK_CKYC') IS NOT NULL
  AND NOT EXISTS (SELECT 1 FROM api_endpoints WHERE id = md5('ckyc:ep:search')::uuid::text);


-- ===== BLOCK A4 : operation KOTAK_CKYC_SEARCH  (expect INSERT 0 1) ==========
-- Category = CKYC.  Mappings are looked up by (insurer + category + direction),
-- so the later Status API MUST use a DIFFERENT category (CKYC_VERIFY).
INSERT INTO api_operations
  (id, api_registry_id, api_endpoint_id, operation_code, api_category_id,
   protocol_id, http_method_id, path_template,
   request_schema_id, response_schema_id, headers_config, version,
   requires_encryption, is_active, is_deleted,
   created_by, updated_by, created_at, updated_at)
SELECT
  md5('ckyc:op:search')::uuid::text,
  e.api_registry_id,
  e.id,
  'KOTAK_CKYC_SEARCH',
  (SELECT id FROM api_engine_key_value_store WHERE code = 'CKYC' AND is_deleted = false LIMIT 1),
  e.protocol_id,
  o.http_method_id,
  NULL, NULL, NULL,
  '{"Content-Type": "application/json"}'::jsonb,
  '1.0',
  false, true, false, 'system', 'system', now(), now()
FROM api_endpoints e, api_operations o
WHERE e.id = md5('ckyc:ep:search')::uuid::text
  AND o.id = '38a41e48-a489-5a79-bfa5-e729570f4e1b'
  AND NOT EXISTS (SELECT 1 FROM api_operations WHERE id = md5('ckyc:op:search')::uuid::text);


-- ===== BLOCK A5 : request mappings, values from the KYC form (expect INSERT 0 11)
INSERT INTO field_mappings
  (id, field_id, i_registry_id, api_category_id, external_field_path, data_direction_id,
   transform_fn_id, is_external_only_field, mapping_config,
   is_array_mapping, array_depth, version, is_active, is_deleted,
   created_by, updated_by, created_at, updated_at)
SELECT
  md5('ckyc:req:' || v.path)::uuid::text, NULL, r.i_registry_id,
  (SELECT id FROM api_engine_key_value_store WHERE code = 'CKYC' AND is_deleted = false LIMIT 1),
  v.path, d.data_direction_id, NULL, false, v.cfg::jsonb,
  false, 0, '1.0', true, false, 'system', 'system', now(), now()
FROM api_registry r
JOIN field_mappings d ON d.id = '9f2600ea-885d-5a3e-8f80-15bfd04721c6'
CROSS JOIN (VALUES
  ('GetRecordType', $j${
    "sourceType": "CONDITIONAL_LOGIC",
    "conditions": [
      { "when": "EQUALS", "field": "customerType", "equals": "Corporate", "then": "LE" },
      { "when": "DEFAULT", "then": "IND" }
    ]}$j$),

  ('InputIdType', $j${
    "sourceType": "USER_INPUT",
    "sourcePath": "documentType",
    "transformFn": { "type": "map",
      "map": { "pan": "C", "aadhaar": "E", "dl": "D", "voterid": "B", "passport": "A" },
      "default": "C" }}$j$),

  ('InputIdNo', $j${
    "sourceType": "CONDITIONAL_LOGIC",
    "conditions": [
      { "when": "EQUALS", "field": "documentType", "equals": "pan",
        "then": { "sourceType": "USER_INPUT", "sourcePath": "panNo" } },
      { "when": "EQUALS", "field": "documentType", "equals": "aadhaar",
        "then": { "sourceType": "USER_INPUT", "sourcePath": "aadharNo",
                  "transformFn": { "type": "slice", "start": -4 } } },
      { "when": "EQUALS", "field": "documentType", "equals": "dl",
        "then": { "sourceType": "USER_INPUT", "sourcePath": "DLNo" } },
      { "when": "EQUALS", "field": "documentType", "equals": "voterid",
        "then": { "sourceType": "USER_INPUT", "sourcePath": "voterID" } },
      { "when": "EQUALS", "field": "documentType", "equals": "passport",
        "then": { "sourceType": "USER_INPUT", "sourcePath": "passportNo" } },
      { "when": "DEFAULT",
        "then": { "sourceType": "USER_INPUT", "sourcePath": "panNo" } }
    ]}$j$),

  ('Gender', $j${
    "sourceType": "CONDITIONAL_LOGIC",
    "conditions": [
      { "when": "EQUALS", "field": "gender", "equals": "Male",        "then": "M" },
      { "when": "EQUALS", "field": "gender", "equals": "M",           "then": "M" },
      { "when": "EQUALS", "field": "gender", "equals": "Female",      "then": "F" },
      { "when": "EQUALS", "field": "gender", "equals": "F",           "then": "F" },
      { "when": "EQUALS", "field": "gender", "equals": "Transgender", "then": "T" },
      { "when": "EQUALS", "field": "gender", "equals": "T",           "then": "T" },
      { "when": "EQUALS", "field": "title",  "equals": "Mr",   "then": "M" },
      { "when": "EQUALS", "field": "title",  "equals": "Mr.",  "then": "M" },
      { "when": "EQUALS", "field": "title",  "equals": "Mrs",  "then": "F" },
      { "when": "EQUALS", "field": "title",  "equals": "Mrs.", "then": "F" },
      { "when": "EQUALS", "field": "title",  "equals": "Ms",   "then": "F" },
      { "when": "EQUALS", "field": "title",  "equals": "Ms.",  "then": "F" },
      { "when": "EQUALS", "field": "title",  "equals": "Miss", "then": "F" },
      { "when": "DEFAULT", "then": "" }
    ]}$j$),

  ('FirstName', $j${
    "sourceType": "CONDITIONAL_LOGIC",
    "conditions": [
      { "when": "EQUALS", "field": "customerType", "equals": "Corporate",
        "then": { "sourceType": "USER_INPUT", "sourcePath": "companyName" } },
      { "when": "DEFAULT",
        "then": { "sourceType": "USER_INPUT", "sourcePath": "firstName",
                  "transformFn": { "type": "split", "separator": " ", "index": 0 } } }
    ]}$j$),

  ('LastName', $j${
    "sourceType": "CONDITIONAL_LOGIC",
    "conditions": [
      { "when": "EQUALS", "field": "customerType", "equals": "Corporate", "then": "" },
      { "when": "CONTAINS", "field": "firstName", "equals": " ",
        "then": { "sourceType": "USER_INPUT", "sourcePath": "firstName",
                  "transformFn": { "type": "regex_replace", "pattern": "^.*\\s+(\\S+)$", "replacement": "$1" } } },
      { "when": "DEFAULT", "then": "" }
    ]}$j$),

  ('DateOfBirth', $j${
    "sourceType": "CONDITIONAL_LOGIC",
    "conditions": [
      { "when": "EQUALS", "field": "customerType", "equals": "Corporate",
        "then": { "sourceType": "USER_INPUT", "sourcePath": "doj",
                  "transformFn": { "type": "date_format", "format": "YYYY-MM-DD" } } },
      { "when": "DEFAULT",
        "then": { "sourceType": "USER_INPUT", "sourcePath": "dob",
                  "transformFn": { "type": "date_format", "format": "YYYY-MM-DD" } } }
    ]}$j$),

  ('BirthYear', $j${
    "sourceType": "CONDITIONAL_LOGIC",
    "conditions": [
      { "when": "EQUALS", "field": "customerType", "equals": "Corporate",
        "then": { "sourceType": "USER_INPUT", "sourcePath": "doj",
                  "transformFn": { "type": "regex_replace", "pattern": "^.*?(\\d{4}).*$", "replacement": "$1" } } },
      { "when": "DEFAULT",
        "then": { "sourceType": "USER_INPUT", "sourcePath": "dob",
                  "transformFn": { "type": "regex_replace", "pattern": "^.*?(\\d{4}).*$", "replacement": "$1" } } }
    ]}$j$),

  ('Pincode',       $j${ "sourceType": "USER_INPUT", "sourcePath": "pincode", "default": "" }$j$),
  ('CustMobileNum', $j${ "sourceType": "USER_INPUT", "sourcePath": "mobileNo" }$j$),
  ('CustEmailId',   $j${ "sourceType": "USER_INPUT", "sourcePath": "Email" }$j$)
) AS v(path, cfg)
WHERE r.code = 'KOTAK_CKYC'
  AND NOT EXISTS (SELECT 1 FROM field_mappings x WHERE x.id = md5('ckyc:req:' || v.path)::uuid::text);


-- ===== BLOCK A6 : request mappings, fixed values (expect INSERT 0 11) =======
-- The code in your project does NOT add these fields itself, so they live here.
-- ClientCallBackURL: where Kotak sends the customer back.  Change later with:
--   UPDATE field_mappings SET mapping_config = '{"sourceType":"STATIC_VALUE","value":"<new url>"}'::jsonb
--   WHERE id = md5('ckyc:req:ClientCallBackURL')::uuid::text;
INSERT INTO field_mappings
  (id, field_id, i_registry_id, api_category_id, external_field_path, data_direction_id,
   transform_fn_id, is_external_only_field, mapping_config,
   is_array_mapping, array_depth, version, is_active, is_deleted,
   created_by, updated_by, created_at, updated_at)
SELECT
  md5('ckyc:req:' || v.path)::uuid::text, NULL, r.i_registry_id,
  (SELECT id FROM api_engine_key_value_store WHERE code = 'CKYC' AND is_deleted = false LIMIT 1),
  v.path, d.data_direction_id, NULL, false, v.cfg::jsonb,
  false, 0, '1.0', true, false, 'system', 'system', now(), now()
FROM api_registry r
JOIN field_mappings d ON d.id = '9f2600ea-885d-5a3e-8f80-15bfd04721c6'
CROSS JOIN (VALUES
  ('SourceApplication',    $j${ "sourceType": "STATIC_VALUE", "value": "BPOS" }$j$),
  ('IsConsentFlag',        $j${ "sourceType": "STATIC_VALUE", "value": true }$j$),
  ('ApplicationRefNumber', $j${ "sourceType": "INTERNAL_GENERATION", "generationType": "UUID_V4" }$j$),
  ('ClientCallBackURL',    $j${ "sourceType": "STATIC_VALUE", "value": "http://localhost:3002/en/insurelogist/proposal" }$j$),
  ('ApplicationFormNo',    $j${ "sourceType": "STATIC_VALUE", "value": "" }$j$),
  ('KYCNumber',            $j${ "sourceType": "STATIC_VALUE", "value": "" }$j$),
  ('TokenId',              $j${ "sourceType": "STATIC_VALUE", "value": "" }$j$),
  ('MiddleName',           $j${ "sourceType": "STATIC_VALUE", "value": "" }$j$),
  ('APITag',               $j${ "sourceType": "STATIC_VALUE", "value": "" }$j$),
  ('CustomerId',           $j${ "sourceType": "STATIC_VALUE", "value": "" }$j$),
  ('ProposalNumber',       $j${ "sourceType": "STATIC_VALUE", "value": "" }$j$)
) AS v(path, cfg)
WHERE r.code = 'KOTAK_CKYC'
  AND NOT EXISTS (SELECT 1 FROM field_mappings x WHERE x.id = md5('ckyc:req:' || v.path)::uuid::text);


-- ===== BLOCK A7 : response mappings (expect INSERT 0 4) =====================
-- Success -> proccessStatus=SUCCESS (KYC page goes to the next page).
-- Anything else -> CKYC FAILED + the Kotak url (KYC page redirects to it).
INSERT INTO field_mappings
  (id, field_id, i_registry_id, api_category_id, external_field_path, data_direction_id,
   transform_fn_id, is_external_only_field, mapping_config,
   is_array_mapping, array_depth, version, is_active, is_deleted,
   created_by, updated_by, created_at, updated_at)
SELECT
  md5('ckyc:res:' || v.path)::uuid::text, NULL, r.i_registry_id,
  (SELECT id FROM api_engine_key_value_store WHERE code = 'CKYC' AND is_deleted = false LIMIT 1),
  v.path, d.data_direction_id, NULL, false, v.cfg::jsonb,
  false, 0, '1.0', true, false, 'system', 'system', now(), now()
FROM api_registry r
JOIN field_mappings d ON d.id = '761ac6d0-32c9-5f95-a149-aad1328edeb6'
CROSS JOIN (VALUES
  ('proccessStatus', $j${
    "sourceType": "CONDITIONAL_LOGIC",
    "conditions": [
      { "when": "EQUALS", "field": "vStatus", "equals": "Success", "then": "SUCCESS" },
      { "when": "DEFAULT", "then": "CKYC FAILED" }
    ]}$j$),

  ('KYC_Redirection_URL', $j${
    "sourceType": "CONDITIONAL_LOGIC",
    "conditions": [
      { "when": "EQUALS", "field": "vStatus", "equals": "Success", "then": "" },
      { "when": "DEFAULT",
        "then": { "sourceType": "USER_INPUT", "sourcePath": "vKYCURL" } }
    ]}$j$),

  ('ckycMessage',  $j${ "sourceType": "USER_INPUT", "sourcePath": "vStatusMessage" }$j$),
  ('ckycTokenId',  $j${ "sourceType": "USER_INPUT", "sourcePath": "TokenId" }$j$)
) AS v(path, cfg)
WHERE r.code = 'KOTAK_CKYC'
  AND NOT EXISTS (SELECT 1 FROM field_mappings x WHERE x.id = md5('ckyc:res:' || v.path)::uuid::text);


-- ===== BLOCK A8 : VERIFY PART 1  (read-only).  Every row must show OK. ======
SELECT item, found, expect,
       CASE WHEN found = expect THEN 'OK' ELSE '<<< CHECK THIS BLOCK' END AS result
FROM (
  SELECT 'auth type KOTAK_CKYC_AES' AS item, count(*)::text AS found, '1' AS expect
    FROM api_engine_key_value_store WHERE code = 'KOTAK_CKYC_AES' AND is_deleted = false
  UNION ALL SELECT 'registry KOTAK_CKYC', count(*)::text, '1' FROM api_registry WHERE code = 'KOTAK_CKYC'
  UNION ALL SELECT 'endpoint header name', coalesce(max(auth_config->>'headerName'), 'MISSING'), 'x-api-key'
    FROM api_endpoints WHERE id = md5('ckyc:ep:search')::uuid::text
  UNION ALL SELECT 'endpoint kotakCkyc.encryptBody', coalesce(max(auth_config->'kotakCkyc'->>'encryptBody'), 'MISSING'), 'true'
    FROM api_endpoints WHERE id = md5('ckyc:ep:search')::uuid::text
  UNION ALL SELECT 'endpoint auth type is KOTAK_CKYC_AES', count(*)::text, '1'
    FROM api_endpoints e JOIN api_engine_key_value_store a ON a.id = e.auth_type_id
    WHERE e.id = md5('ckyc:ep:search')::uuid::text AND a.code = 'KOTAK_CKYC_AES'
  UNION ALL SELECT 'operation KOTAK_CKYC_SEARCH', count(*)::text, '1' FROM api_operations WHERE operation_code = 'KOTAK_CKYC_SEARCH'
  UNION ALL SELECT 'operation category is CKYC', count(*)::text, '1'
    FROM api_operations o JOIN api_engine_key_value_store c ON c.id = o.api_category_id
    WHERE o.operation_code = 'KOTAK_CKYC_SEARCH' AND c.code = 'CKYC'
  UNION ALL SELECT 'request mappings', count(*)::text, '22' FROM field_mappings WHERE id IN
    (SELECT md5('ckyc:req:' || p)::uuid::text FROM unnest(ARRAY['GetRecordType','InputIdType','InputIdNo','Gender','FirstName','LastName','DateOfBirth','BirthYear','Pincode','CustMobileNum','CustEmailId','SourceApplication','IsConsentFlag','ApplicationRefNumber','ClientCallBackURL','ApplicationFormNo','KYCNumber','TokenId','MiddleName','APITag','CustomerId','ProposalNumber']) AS p)
  UNION ALL SELECT 'response mappings', count(*)::text, '4' FROM field_mappings WHERE id IN
    (SELECT md5('ckyc:res:' || p)::uuid::text FROM unnest(ARRAY['proccessStatus','KYC_Redirection_URL','ckycMessage','ckycTokenId']) AS p)
  UNION ALL SELECT 'mappings use CKYC category + insurer Kotak', count(*)::text, '26' FROM field_mappings m
    JOIN api_engine_key_value_store c ON c.id = m.api_category_id AND c.code = 'CKYC'
    WHERE m.i_registry_id = 'bf55a922-22dc-5b90-af92-1065751d059a'
) t;

-- ============================================================================
-- Kotak CKYC  -  PART 2 of 2  -  run in the  ORCHESTRATION  DATABASE
-- Run only after PART 1 verifies OK.  Select ONE block, press F5.  No DELETE here.
-- Safe to run twice (ON CONFLICT DO NOTHING).
-- ============================================================================


-- ===== BLOCK O0 : PRE-FLIGHT (read-only).  Every row must show OK. ==========
SELECT item, n AS found, expect,
       CASE WHEN n = expect THEN 'OK' ELSE '<<< FIX BEFORE CONTINUING' END AS result
FROM (
  SELECT 'workflow MTOR_KYC_WF exists' AS item, count(*) AS n, 1 AS expect
    FROM workflow_dictionary WHERE code = 'MTOR_KYC_WF' AND is_deleted = false
  UNION ALL SELECT 'LEFTOVER KOTAK_CKYC steps', count(*), 0 FROM workflow_steps WHERE step_code LIKE 'KOTAK_CKYC%'
) t;


-- ===== BLOCK O1 : workflow step  (expect INSERT 0 1) ========================
-- step_order 9 is also used by SBI / National CKYC; steps are per insurer so no clash.
INSERT INTO workflow_steps
  (id, workflow_dictionary_id, step_code, step_name, step_type_id, step_order,
   is_parallel, is_optional, is_active, is_deleted,
   created_by, updated_by, created_at, updated_at)
SELECT
  md5('ckyc:step:search')::uuid::text,
  w.id,
  'KOTAK_CKYC_SEARCH',
  'Kotak CKYC Search',
  '9a1b2c44-4d11-4b0b-a111-3eab90102021',
  9, false, false, true, false,
  'system', 'system', now(), now()
FROM workflow_dictionary w
WHERE w.code = 'MTOR_KYC_WF' AND w.is_deleted = false
ON CONFLICT (id) DO NOTHING;


-- ===== BLOCK O2 : bind the step to the CKYC search operation (INSERT 0 1) ===
INSERT INTO workflow_bindings
  (id, workflow_step_id, binding_type_id, binding_id, environment_id,
   is_active, is_deleted, created_by, updated_by, created_at, updated_at)
VALUES
  (md5('ckyc:binding:search')::uuid::text,
   md5('ckyc:step:search')::uuid::text,
   'a1c9b001-1f55-4f12-9a21-5aef10204041',
   md5('ckyc:op:search')::uuid::text,
   '18bbb0bb-828f-4bed-9d3e-cf9d1fb4d8bd',
   true, false, 'system', 'system', now(), now())
ON CONFLICT (id) DO NOTHING;


-- ===== BLOCK O3 : tie the step to Kotak  (expect INSERT 0 1) ================
INSERT INTO insurer_workflow_config
  (id, i_registry_id, workflow_id, workflow_step_id,
   is_active, is_deleted, created_by, updated_by, created_at, updated_at)
SELECT
  md5('ckyc:iwc:search')::uuid::text,
  'bf55a922-22dc-5b90-af92-1065751d059a',
  w.id,
  md5('ckyc:step:search')::uuid::text,
  true, false, 'system', 'system', now(), now()
FROM workflow_dictionary w
WHERE w.code = 'MTOR_KYC_WF' AND w.is_deleted = false
ON CONFLICT (id) DO NOTHING;


-- ===== BLOCK O4 : VERIFY PART 2 (read-only).  Must show 1 row, all true. ====
SELECT w.code AS workflow, s.step_code, s.step_order,
       c.i_registry_id  = 'bf55a922-22dc-5b90-af92-1065751d059a'        AS tied_to_kotak,
       b.binding_id     = md5('ckyc:op:search')::uuid::text             AS bound_to_search_operation,
       b.environment_id = '18bbb0bb-828f-4bed-9d3e-cf9d1fb4d8bd'        AS same_env_as_other_steps
FROM workflow_steps s
JOIN workflow_dictionary w ON w.id = s.workflow_dictionary_id
JOIN insurer_workflow_config c ON c.workflow_step_id = s.id
JOIN workflow_bindings b ON b.workflow_step_id = s.id
WHERE s.step_code = 'KOTAK_CKYC_SEARCH';



-- ============================================================================
-- Kotak CKYC  -  PART 1 of 2  -  run in the  api_engine  DATABASE
-- Matches the code in YOUR project: kotak-ckyc-crypto.ts + http-client.service.ts
--   auth type code  : KOTAK_CKYC_AES
--   endpoint config : auth_config.kotakCkyc  (+ tokenSource ENV for the x-api-key header)
--
-- HOW TO RUN: select ONE block (from its "BLOCK" line to its ";"), press F5, read the
-- message.  Never run the whole file.  There is no DELETE anywhere in this file.
-- Every insert is safe to run twice (NOT EXISTS on the row id).
-- ============================================================================


-- ===== BLOCK A0 : PRE-FLIGHT (read-only).  Every row must show OK. ==========
SELECT item, n AS found, expect,
       CASE WHEN n = expect THEN 'OK' ELSE '<<< FIX BEFORE CONTINUING' END AS result
FROM (
  SELECT 'REF quote endpoint'  AS item, count(*) AS n, 1 AS expect FROM api_endpoints  WHERE id = '7cceb9fd-411a-5fb7-856b-df2ad90fa10c'
  UNION ALL SELECT 'REF quote operation',        count(*), 1 FROM api_operations WHERE id = '38a41e48-a489-5a79-bfa5-e729570f4e1b'
  UNION ALL SELECT 'REF request mapping',        count(*), 1 FROM field_mappings WHERE id = '9f2600ea-885d-5a3e-8f80-15bfd04721c6'
  UNION ALL SELECT 'REF response mapping',       count(*), 1 FROM field_mappings WHERE id = '761ac6d0-32c9-5f95-a149-aad1328edeb6'
  UNION ALL SELECT 'REF OAUTH2 auth type',       count(*), 1 FROM api_engine_key_value_store WHERE id = '47c63b24-4ffb-47fb-a562-9d2b0cce6041'
  UNION ALL SELECT 'REF registry KOTAK_QUOTE',   count(*), 1 FROM api_registry WHERE code = 'KOTAK_QUOTE'
  UNION ALL SELECT 'category CKYC (search)',     count(*), 1 FROM api_engine_key_value_store WHERE code = 'CKYC' AND is_deleted = false
  UNION ALL SELECT 'category CKYC_VERIFY',       count(*), 1 FROM api_engine_key_value_store WHERE code = 'CKYC_VERIFY' AND is_deleted = false
  UNION ALL SELECT 'LEFTOVER registry',          count(*), 0 FROM api_registry WHERE code = 'KOTAK_CKYC'
  UNION ALL SELECT 'LEFTOVER operations',        count(*), 0 FROM api_operations WHERE operation_code LIKE 'KOTAK_CKYC%'
  UNION ALL SELECT 'LEFTOVER orbit endpoints',   count(*), 0 FROM api_endpoints WHERE endpoint_url LIKE '%orbit.zurichkotak.com%'
  UNION ALL SELECT 'LEFTOVER auth types',        count(*), 0 FROM api_engine_key_value_store WHERE code IN ('KOTAK_CKYC_AES', 'CKYC_AES_CBC')
) t;


-- ===== BLOCK A1 : auth type  KOTAK_CKYC_AES  (expect INSERT 0 1) ============
INSERT INTO api_engine_key_value_store
  (id, category_id, key_name, code, parent_key_id, metadata,
   is_active, is_deleted, created_by, updated_by, created_at, updated_at)
SELECT
  md5('ckyc:auth-type')::uuid::text,
  category_id,
  'KOTAK_CKYC_AES',
  'KOTAK_CKYC_AES',
  NULL, NULL,
  true, false, 'system', 'system', now(), now()
FROM api_engine_key_value_store
WHERE id = '47c63b24-4ffb-47fb-a562-9d2b0cce6041'
  AND NOT EXISTS (SELECT 1 FROM api_engine_key_value_store WHERE code = 'KOTAK_CKYC_AES' AND is_deleted = false);


-- ===== BLOCK A2 : api registry  KOTAK_CKYC  (expect INSERT 0 1) =============
INSERT INTO api_registry
  (id, i_registry_id, name, code, g_product_id, g_sub_product_id, variant_id,
   description, api_status_id, is_active, is_deleted,
   created_by, updated_by, created_at, updated_at)
SELECT
  md5('ckyc:registry')::uuid::text,
  i_registry_id,
  'Kotak Motor CKYC',
  'KOTAK_CKYC',
  g_product_id, NULL, NULL,
  'Zurich Kotak CKYC search (AES encrypted, UAT)',
  api_status_id,
  true, false, 'system', 'system', now(), now()
FROM api_registry
WHERE code = 'KOTAK_QUOTE'
  AND NOT EXISTS (SELECT 1 FROM api_registry WHERE code = 'KOTAK_CKYC');


-- ===== BLOCK A3 : search endpoint  (expect INSERT 0 1) ======================
-- Secrets are NOT stored here.  The x-api-key comes from env KOTAK_CKYC_API_KEY
-- (tokenSource ENV).  Login id / password / client secret come from env too.
INSERT INTO api_endpoints
  (id, api_registry_id, environment_id, endpoint_url, protocol_id, auth_type_id,
   auth_config, timeout_ms, is_active, is_deleted,
   created_by, updated_by, created_at, updated_at)
SELECT
  md5('ckyc:ep:search')::uuid::text,
  (SELECT id FROM api_registry WHERE code = 'KOTAK_CKYC'),
  q.environment_id,
  'https://orbit.zurichkotak.com/v1/nebula85-uat',
  q.protocol_id,
  (SELECT id FROM api_engine_key_value_store WHERE code = 'KOTAK_CKYC_AES' AND is_deleted = false LIMIT 1),
  $json${
    "tokenSource": "ENV",
    "envKey": "KOTAK_CKYC_API_KEY",
    "headerName": "x-api-key",
    "kotakCkyc": {
      "tokenUrl": "https://uatbposapi.zurichkotak.com/BPOS_USER_SERVICE/wsUserManagementServices.svc/Fn_Get_Service_Access_Token_For_User",
      "encryptBody": true,
      "tokenTtlSeconds": 600
    }
  }$json$::jsonb,
  30000, true, false, 'system', 'system', now(), now()
FROM api_endpoints q
WHERE q.id = '7cceb9fd-411a-5fb7-856b-df2ad90fa10c'
  AND (SELECT id FROM api_registry WHERE code = 'KOTAK_CKYC') IS NOT NULL
  AND NOT EXISTS (SELECT 1 FROM api_endpoints WHERE id = md5('ckyc:ep:search')::uuid::text);


-- ===== BLOCK A4 : operation KOTAK_CKYC_SEARCH  (expect INSERT 0 1) ==========
-- Category = CKYC.  Mappings are looked up by (insurer + category + direction),
-- so the later Status API MUST use a DIFFERENT category (CKYC_VERIFY).
INSERT INTO api_operations
  (id, api_registry_id, api_endpoint_id, operation_code, api_category_id,
   protocol_id, http_method_id, path_template,
   request_schema_id, response_schema_id, headers_config, version,
   requires_encryption, is_active, is_deleted,
   created_by, updated_by, created_at, updated_at)
SELECT
  md5('ckyc:op:search')::uuid::text,
  e.api_registry_id,
  e.id,
  'KOTAK_CKYC_SEARCH',
  (SELECT id FROM api_engine_key_value_store WHERE code = 'CKYC' AND is_deleted = false LIMIT 1),
  e.protocol_id,
  o.http_method_id,
  NULL, NULL, NULL,
  '{"Content-Type": "application/json"}'::jsonb,
  '1.0',
  false, true, false, 'system', 'system', now(), now()
FROM api_endpoints e, api_operations o
WHERE e.id = md5('ckyc:ep:search')::uuid::text
  AND o.id = '38a41e48-a489-5a79-bfa5-e729570f4e1b'
  AND NOT EXISTS (SELECT 1 FROM api_operations WHERE id = md5('ckyc:op:search')::uuid::text);


-- ===== BLOCK A5 : request mappings, values from the KYC form (expect INSERT 0 11)
INSERT INTO field_mappings
  (id, field_id, i_registry_id, api_category_id, external_field_path, data_direction_id,
   transform_fn_id, is_external_only_field, mapping_config,
   is_array_mapping, array_depth, version, is_active, is_deleted,
   created_by, updated_by, created_at, updated_at)
SELECT
  md5('ckyc:req:' || v.path)::uuid::text, NULL, r.i_registry_id,
  (SELECT id FROM api_engine_key_value_store WHERE code = 'CKYC' AND is_deleted = false LIMIT 1),
  v.path, d.data_direction_id, NULL, false, v.cfg::jsonb,
  false, 0, '1.0', true, false, 'system', 'system', now(), now()
FROM api_registry r
JOIN field_mappings d ON d.id = '9f2600ea-885d-5a3e-8f80-15bfd04721c6'
CROSS JOIN (VALUES
  ('GetRecordType', $j${
    "sourceType": "CONDITIONAL_LOGIC",
    "conditions": [
      { "when": "EQUALS", "field": "customerType", "equals": "Corporate", "then": "LE" },
      { "when": "DEFAULT", "then": "IND" }
    ]}$j$),

  ('InputIdType', $j${
    "sourceType": "USER_INPUT",
    "sourcePath": "documentType",
    "transformFn": { "type": "map",
      "map": { "pan": "C", "aadhaar": "E", "dl": "D", "voterid": "B", "passport": "A" },
      "default": "C" }}$j$),

  ('InputIdNo', $j${
    "sourceType": "CONDITIONAL_LOGIC",
    "conditions": [
      { "when": "EQUALS", "field": "documentType", "equals": "pan",
        "then": { "sourceType": "USER_INPUT", "sourcePath": "panNo" } },
      { "when": "EQUALS", "field": "documentType", "equals": "aadhaar",
        "then": { "sourceType": "USER_INPUT", "sourcePath": "aadharNo",
                  "transformFn": { "type": "slice", "start": -4 } } },
      { "when": "EQUALS", "field": "documentType", "equals": "dl",
        "then": { "sourceType": "USER_INPUT", "sourcePath": "DLNo" } },
      { "when": "EQUALS", "field": "documentType", "equals": "voterid",
        "then": { "sourceType": "USER_INPUT", "sourcePath": "voterID" } },
      { "when": "EQUALS", "field": "documentType", "equals": "passport",
        "then": { "sourceType": "USER_INPUT", "sourcePath": "passportNo" } },
      { "when": "DEFAULT",
        "then": { "sourceType": "USER_INPUT", "sourcePath": "panNo" } }
    ]}$j$),

  ('Gender', $j${
    "sourceType": "CONDITIONAL_LOGIC",
    "conditions": [
      { "when": "EQUALS", "field": "gender", "equals": "Male",        "then": "M" },
      { "when": "EQUALS", "field": "gender", "equals": "M",           "then": "M" },
      { "when": "EQUALS", "field": "gender", "equals": "Female",      "then": "F" },
      { "when": "EQUALS", "field": "gender", "equals": "F",           "then": "F" },
      { "when": "EQUALS", "field": "gender", "equals": "Transgender", "then": "T" },
      { "when": "EQUALS", "field": "gender", "equals": "T",           "then": "T" },
      { "when": "EQUALS", "field": "title",  "equals": "Mr",   "then": "M" },
      { "when": "EQUALS", "field": "title",  "equals": "Mr.",  "then": "M" },
      { "when": "EQUALS", "field": "title",  "equals": "Mrs",  "then": "F" },
      { "when": "EQUALS", "field": "title",  "equals": "Mrs.", "then": "F" },
      { "when": "EQUALS", "field": "title",  "equals": "Ms",   "then": "F" },
      { "when": "EQUALS", "field": "title",  "equals": "Ms.",  "then": "F" },
      { "when": "EQUALS", "field": "title",  "equals": "Miss", "then": "F" },
      { "when": "DEFAULT", "then": "" }
    ]}$j$),

  ('FirstName', $j${
    "sourceType": "CONDITIONAL_LOGIC",
    "conditions": [
      { "when": "EQUALS", "field": "customerType", "equals": "Corporate",
        "then": { "sourceType": "USER_INPUT", "sourcePath": "companyName" } },
      { "when": "DEFAULT",
        "then": { "sourceType": "USER_INPUT", "sourcePath": "firstName",
                  "transformFn": { "type": "split", "separator": " ", "index": 0 } } }
    ]}$j$),

  ('LastName', $j${
    "sourceType": "CONDITIONAL_LOGIC",
    "conditions": [
      { "when": "EQUALS", "field": "customerType", "equals": "Corporate", "then": "" },
      { "when": "CONTAINS", "field": "firstName", "equals": " ",
        "then": { "sourceType": "USER_INPUT", "sourcePath": "firstName",
                  "transformFn": { "type": "regex_replace", "pattern": "^.*\\s+(\\S+)$", "replacement": "$1" } } },
      { "when": "DEFAULT", "then": "" }
    ]}$j$),

  ('DateOfBirth', $j${
    "sourceType": "CONDITIONAL_LOGIC",
    "conditions": [
      { "when": "EQUALS", "field": "customerType", "equals": "Corporate",
        "then": { "sourceType": "USER_INPUT", "sourcePath": "doj",
                  "transformFn": { "type": "date_format", "format": "DD-MM-YYYY" } } },
      { "when": "DEFAULT",
        "then": { "sourceType": "USER_INPUT", "sourcePath": "dob",
                  "transformFn": { "type": "date_format", "format": "DD-MM-YYYY" } } }
    ]}$j$),

  ('BirthYear', $j${
    "sourceType": "CONDITIONAL_LOGIC",
    "conditions": [
      { "when": "EQUALS", "field": "customerType", "equals": "Corporate",
        "then": { "sourceType": "USER_INPUT", "sourcePath": "doj",
                  "transformFn": { "type": "regex_replace", "pattern": "^.*?(\\d{4}).*$", "replacement": "$1" } } },
      { "when": "DEFAULT",
        "then": { "sourceType": "USER_INPUT", "sourcePath": "dob",
                  "transformFn": { "type": "regex_replace", "pattern": "^.*?(\\d{4}).*$", "replacement": "$1" } } }
    ]}$j$),

  ('Pincode',       $j${ "sourceType": "USER_INPUT", "sourcePath": "pincode", "default": "" }$j$),
  ('CustMobileNum', $j${ "sourceType": "USER_INPUT", "sourcePath": "mobileNo" }$j$),
  ('CustEmailId',   $j${ "sourceType": "USER_INPUT", "sourcePath": "Email" }$j$)
) AS v(path, cfg)
WHERE r.code = 'KOTAK_CKYC'
  AND NOT EXISTS (SELECT 1 FROM field_mappings x WHERE x.id = md5('ckyc:req:' || v.path)::uuid::text);


-- ===== BLOCK A6 : request mappings, fixed values (expect INSERT 0 11) =======
-- The code in your project does NOT add these fields itself, so they live here.
-- ClientCallBackURL: where Kotak sends the customer back.  Change later with:
--   UPDATE field_mappings SET mapping_config = '{"sourceType":"STATIC_VALUE","value":"<new url>"}'::jsonb
--   WHERE id = md5('ckyc:req:ClientCallBackURL')::uuid::text;
INSERT INTO field_mappings
  (id, field_id, i_registry_id, api_category_id, external_field_path, data_direction_id,
   transform_fn_id, is_external_only_field, mapping_config,
   is_array_mapping, array_depth, version, is_active, is_deleted,
   created_by, updated_by, created_at, updated_at)
SELECT
  md5('ckyc:req:' || v.path)::uuid::text, NULL, r.i_registry_id,
  (SELECT id FROM api_engine_key_value_store WHERE code = 'CKYC' AND is_deleted = false LIMIT 1),
  v.path, d.data_direction_id, NULL, false, v.cfg::jsonb,
  false, 0, '1.0', true, false, 'system', 'system', now(), now()
FROM api_registry r
JOIN field_mappings d ON d.id = '9f2600ea-885d-5a3e-8f80-15bfd04721c6'
CROSS JOIN (VALUES
  ('SourceApplication',    $j${ "sourceType": "STATIC_VALUE", "value": "BPOS" }$j$),
  ('IsConsentFlag',        $j${ "sourceType": "STATIC_VALUE", "value": true }$j$),
  ('ApplicationRefNumber', $j${ "sourceType": "INTERNAL_GENERATION", "generationType": "UUID_V4" }$j$),
  ('ClientCallBackURL',    $j${ "sourceType": "STATIC_VALUE", "value": "http://localhost:3002/en/insurelogist/proposal" }$j$),
  ('ApplicationFormNo',    $j${ "sourceType": "STATIC_VALUE", "value": "" }$j$),
  ('KYCNumber',            $j${ "sourceType": "STATIC_VALUE", "value": "" }$j$),
  ('TokenId',              $j${ "sourceType": "STATIC_VALUE", "value": "" }$j$),
  ('MiddleName',           $j${ "sourceType": "STATIC_VALUE", "value": "" }$j$),
  ('APITag',               $j${ "sourceType": "STATIC_VALUE", "value": "" }$j$),
  ('CustomerId',           $j${ "sourceType": "STATIC_VALUE", "value": "" }$j$),
  ('ProposalNumber',       $j${ "sourceType": "STATIC_VALUE", "value": "" }$j$)
) AS v(path, cfg)
WHERE r.code = 'KOTAK_CKYC'
  AND NOT EXISTS (SELECT 1 FROM field_mappings x WHERE x.id = md5('ckyc:req:' || v.path)::uuid::text);


-- ===== BLOCK A7 : response mappings (expect INSERT 0 4) =====================
-- Success -> proccessStatus=SUCCESS (KYC page goes to the next page).
-- Anything else -> CKYC FAILED + the Kotak url (KYC page redirects to it).
INSERT INTO field_mappings
  (id, field_id, i_registry_id, api_category_id, external_field_path, data_direction_id,
   transform_fn_id, is_external_only_field, mapping_config,
   is_array_mapping, array_depth, version, is_active, is_deleted,
   created_by, updated_by, created_at, updated_at)
SELECT
  md5('ckyc:res:' || v.path)::uuid::text, NULL, r.i_registry_id,
  (SELECT id FROM api_engine_key_value_store WHERE code = 'CKYC' AND is_deleted = false LIMIT 1),
  v.path, d.data_direction_id, NULL, false, v.cfg::jsonb,
  false, 0, '1.0', true, false, 'system', 'system', now(), now()
FROM api_registry r
JOIN field_mappings d ON d.id = '761ac6d0-32c9-5f95-a149-aad1328edeb6'
CROSS JOIN (VALUES
  ('proccessStatus', $j${
    "sourceType": "CONDITIONAL_LOGIC",
    "conditions": [
      { "when": "EQUALS", "field": "vStatus", "equals": "Success", "then": "SUCCESS" },
      { "when": "DEFAULT", "then": "CKYC FAILED" }
    ]}$j$),

  ('KYC_Redirection_URL', $j${
    "sourceType": "CONDITIONAL_LOGIC",
    "conditions": [
      { "when": "EQUALS", "field": "vStatus", "equals": "Success", "then": "" },
      { "when": "DEFAULT",
        "then": { "sourceType": "USER_INPUT", "sourcePath": "vKYCURL" } }
    ]}$j$),

  ('ckycMessage',  $j${ "sourceType": "USER_INPUT", "sourcePath": "vStatusMessage" }$j$),
  ('ckycTokenId',  $j${ "sourceType": "USER_INPUT", "sourcePath": "TokenId" }$j$)
) AS v(path, cfg)
WHERE r.code = 'KOTAK_CKYC'
  AND NOT EXISTS (SELECT 1 FROM field_mappings x WHERE x.id = md5('ckyc:res:' || v.path)::uuid::text);


-- ===== BLOCK A8 : VERIFY PART 1  (read-only).  Every row must show OK. ======
SELECT item, found, expect,
       CASE WHEN found = expect THEN 'OK' ELSE '<<< CHECK THIS BLOCK' END AS result
FROM (
  SELECT 'auth type KOTAK_CKYC_AES' AS item, count(*)::text AS found, '1' AS expect
    FROM api_engine_key_value_store WHERE code = 'KOTAK_CKYC_AES' AND is_deleted = false
  UNION ALL SELECT 'registry KOTAK_CKYC', count(*)::text, '1' FROM api_registry WHERE code = 'KOTAK_CKYC'
  UNION ALL SELECT 'endpoint header name', coalesce(max(auth_config->>'headerName'), 'MISSING'), 'x-api-key'
    FROM api_endpoints WHERE id = md5('ckyc:ep:search')::uuid::text
  UNION ALL SELECT 'endpoint kotakCkyc.encryptBody', coalesce(max(auth_config->'kotakCkyc'->>'encryptBody'), 'MISSING'), 'true'
    FROM api_endpoints WHERE id = md5('ckyc:ep:search')::uuid::text
  UNION ALL SELECT 'endpoint auth type is KOTAK_CKYC_AES', count(*)::text, '1'
    FROM api_endpoints e JOIN api_engine_key_value_store a ON a.id = e.auth_type_id
    WHERE e.id = md5('ckyc:ep:search')::uuid::text AND a.code = 'KOTAK_CKYC_AES'
  UNION ALL SELECT 'operation KOTAK_CKYC_SEARCH', count(*)::text, '1' FROM api_operations WHERE operation_code = 'KOTAK_CKYC_SEARCH'
  UNION ALL SELECT 'operation category is CKYC', count(*)::text, '1'
    FROM api_operations o JOIN api_engine_key_value_store c ON c.id = o.api_category_id
    WHERE o.operation_code = 'KOTAK_CKYC_SEARCH' AND c.code = 'CKYC'
  UNION ALL SELECT 'request mappings', count(*)::text, '22' FROM field_mappings WHERE id IN
    (SELECT md5('ckyc:req:' || p)::uuid::text FROM unnest(ARRAY['GetRecordType','InputIdType','InputIdNo','Gender','FirstName','LastName','DateOfBirth','BirthYear','Pincode','CustMobileNum','CustEmailId','SourceApplication','IsConsentFlag','ApplicationRefNumber','ClientCallBackURL','ApplicationFormNo','KYCNumber','TokenId','MiddleName','APITag','CustomerId','ProposalNumber']) AS p)
  UNION ALL SELECT 'response mappings', count(*)::text, '4' FROM field_mappings WHERE id IN
    (SELECT md5('ckyc:res:' || p)::uuid::text FROM unnest(ARRAY['proccessStatus','KYC_Redirection_URL','ckycMessage','ckycTokenId']) AS p)
  UNION ALL SELECT 'mappings use CKYC category + insurer Kotak', count(*)::text, '26' FROM field_mappings m
    JOIN api_engine_key_value_store c ON c.id = m.api_category_id AND c.code = 'CKYC'
    WHERE m.i_registry_id = 'bf55a922-22dc-5b90-af92-1065751d059a'
) t;