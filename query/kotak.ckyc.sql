-- ===== QUERY 1 (API-ENGINE db): masters - insert or update =====
BEGIN;
INSERT INTO api_engine_key_value_category (id, category_name, code, description, is_active, is_deleted, created_by, updated_by, created_at, updated_at) VALUES
  ('667e992a-4c1b-5402-8cf8-68786e10af6d', 'Kotak CKYC Get Record Type', 'KOTAK_CKYC_RECORD_TYPE', 'Table 1 - Get Record Type', true, false, 'system', 'system', now(), now()),
  ('9e94846a-eac1-5204-a87c-687527b9f8f5', 'Kotak CKYC Input Id Type', 'KOTAK_CKYC_ID_TYPE', 'Table 1.1 - InputIdType', true, false, 'system', 'system', now(), now()),
  ('39e8a6a4-9b48-55fa-adfc-0fb1e41d5ffa', 'Kotak CKYC Gender', 'KOTAK_CKYC_GENDER', 'Table 1.2 - Gender Category', true, false, 'system', 'system', now(), now())
ON CONFLICT (id) DO UPDATE SET category_name = EXCLUDED.category_name, description = EXCLUDED.description, is_active = true, is_deleted = false, updated_at = now();

INSERT INTO api_engine_key_value_store (id, category_id, key_name, code, metadata, is_active, is_deleted, created_by, updated_by, created_at, updated_at) VALUES
  ('0c788c90-6153-53ce-bc8a-535bca4bd46f', '667e992a-4c1b-5402-8cf8-68786e10af6d', 'Individuals (if an individual record needs to be fetched)', 'IND', NULL, true, false, 'system', 'system', now(), now()),
  ('cb745e64-ad75-50f4-8166-ddf2b00eb270', '667e992a-4c1b-5402-8cf8-68786e10af6d', 'Non-Individuals (if an organization or company record needs to be fetched)', 'LE', NULL, true, false, 'system', 'system', now(), now()),
  ('e50796ea-29c2-530c-bf0a-a11533fe7b88', '9e94846a-eac1-5204-a87c-687527b9f8f5', 'Passport', 'A', '{"applicableFor": "Individual", "maxLength": 20, "example": "L7622463"}'::jsonb, true, false, 'system', 'system', now(), now()),
  ('973d8d81-ad26-516f-ad2f-bee221a34448', '9e94846a-eac1-5204-a87c-687527b9f8f5', 'Voter ID', 'B', '{"applicableFor": "Individual", "maxLength": 20, "example": "UTC875654"}'::jsonb, true, false, 'system', 'system', now(), now()),
  ('34fb2dbb-ed1c-5a07-aba2-7f91956b2de3', '9e94846a-eac1-5204-a87c-687527b9f8f5', 'PAN', 'C', '{"applicableFor": "Both", "maxLength": 10, "example": "DCVPM4582S"}'::jsonb, true, false, 'system', 'system', now(), now()),
  ('10ec50c7-904d-58ef-8277-a56589bf6145', '9e94846a-eac1-5204-a87c-687527b9f8f5', 'Driving Licence', 'D', '{"applicableFor": "Individual", "maxLength": 20, "example": "MH013456"}'::jsonb, true, false, 'system', 'system', now(), now()),
  ('762eb0ed-2f2c-5ff3-b157-6f730ceb47de', '9e94846a-eac1-5204-a87c-687527b9f8f5', 'Aadhar CardID', 'E', '{"applicableFor": "Individual", "maxLength": 4, "example": "4323", "note": "Last four digits only"}'::jsonb, true, false, 'system', 'system', now(), now()),
  ('77daa3d6-3cc5-578c-b3fe-7549f30a59df', '9e94846a-eac1-5204-a87c-687527b9f8f5', 'CKYC Identifier', 'Z', '{"applicableFor": "Both", "maxLength": 14, "example": "30078420558947"}'::jsonb, true, false, 'system', 'system', now(), now()),
  ('c833839c-d25d-5d4f-b2f4-17773c63181b', '39e8a6a4-9b48-55fa-adfc-0fb1e41d5ffa', 'Male', 'M', NULL, true, false, 'system', 'system', now(), now()),
  ('58b2903e-6706-5a71-9254-0e69abb31b9c', '39e8a6a4-9b48-55fa-adfc-0fb1e41d5ffa', 'Female', 'F', NULL, true, false, 'system', 'system', now(), now()),
  ('c29ab70f-9f6f-59e7-a31f-dc7cc44bd085', '39e8a6a4-9b48-55fa-adfc-0fb1e41d5ffa', 'Transgender', 'T', NULL, true, false, 'system', 'system', now(), now())
ON CONFLICT (id) DO UPDATE SET key_name = EXCLUDED.key_name, code = EXCLUDED.code, metadata = EXCLUDED.metadata, is_active = true, is_deleted = false, updated_at = now();
COMMIT;

-- ===== QUERY 2 (API-ENGINE db): fix PartnerRequestId + pass TokenId + use the ID-type master =====
BEGIN;

-- 2a. PartnerRequestId: stop sending the UUID. With no mapping the engine generates 'REQ' + timestamp,
--     the exact format that already worked with Kotak. (Kotak echoes it back as vPartnerRequestID.)
UPDATE field_mappings
   SET is_active = false, is_deleted = true, updated_at = now()
 WHERE i_registry_id = 'bf55a922-22dc-5b90-af92-1065751d059a' AND api_category_id = '2a51ba57-0a91-4b08-a4b1-6baeac70605f'
   AND external_field_path = 'PartnerRequestId' AND data_direction_id = '17af23e2-7c41-4cec-8457-5a4c3b991dbb';

-- 2b. Search response: expose TokenId (the Status call needs it)
INSERT INTO field_mappings (id, field_id, i_registry_id, api_category_id, external_field_path, data_direction_id, transform_fn_id, is_external_only_field, mapping_config, is_array_mapping, array_depth, version, is_active, is_deleted, created_by, updated_by, created_at, updated_at)
VALUES ('3668d0a9-7d81-59c1-9716-bb6398c02323', NULL, 'bf55a922-22dc-5b90-af92-1065751d059a', '2a51ba57-0a91-4b08-a4b1-6baeac70605f', 'tokenId', 'f964791f-e795-41f2-8ca9-2635bd2b1c80', NULL, false,
  $j${"sourceType": "USER_INPUT", "sourcePath": "TokenId"}$j$::jsonb, false, 0, '1.0', true, false, 'system', 'system', now(), now())
ON CONFLICT (id) DO UPDATE SET mapping_config = EXCLUDED.mapping_config, is_active = true, is_deleted = false, updated_at = now();

-- 2c. InputIdType follows the proof type chosen on the KYC page (master Table 1.1)
UPDATE field_mappings SET mapping_config = $j${"sourceType": "USER_INPUT", "sourcePath": "documentType", "transformFn": {"type": "map", "map": {"pan": "C", "aadhaar": "E", "voterid": "B", "dl": "D", "passport": "A"}, "default": "C"}}$j$::jsonb, updated_at = now()
 WHERE id = '5a939f33-690e-54d9-a21d-00547e95ca86';

-- 2d. InputIdNo follows the same proof type (Aadhaar = last 4 digits)
UPDATE field_mappings SET mapping_config = $j${"sourceType": "CONDITIONAL_LOGIC", "conditions": [{"when": "EQUALS", "field": "documentType", "equals": "aadhaar", "then": {"sourceType": "USER_INPUT", "sourcePath": "aadharNo", "transformFn": {"type": "regex_replace", "pattern": "^\\d{8}", "replacement": ""}}}, {"when": "EQUALS", "field": "documentType", "equals": "voterid", "then": {"sourceType": "USER_INPUT", "sourcePath": "voterID"}}, {"when": "EQUALS", "field": "documentType", "equals": "dl", "then": {"sourceType": "USER_INPUT", "sourcePath": "DLNo"}}, {"when": "EQUALS", "field": "documentType", "equals": "passport", "then": {"sourceType": "USER_INPUT", "sourcePath": "passportNo"}}, {"when": "DEFAULT", "then": {"sourceType": "USER_INPUT", "sourcePath": "panNo"}}]}$j$::jsonb, updated_at = now()
 WHERE id = 'b1c4f435-e269-5893-ae18-60f0f277bce8';

COMMIT;

-- ===== QUERY 3 (ORCHESTRATION db): pass TokenId into the OTP / Status workflow =====
UPDATE workflow_steps
   SET config = $j${
  "sources": [
    {
      "stepCode": "KOTAK_CKYC_SEARCH",
      "mandatory": true,
      "sourceType": "input",
      "workflowCode": "MTOR_KYC_WF"
    },
    {
      "stepCode": "KOTAK_CKYC_SEARCH",
      "mandatory": true,
      "sourceType": "output",
      "workflowCode": "MTOR_KYC_WF"
    }
  ],
  "mappings": [
    {
      "to": "partnerRequestId",
      "from": "partnerRequestId"
    },
    {
      "to": "tokenId",
      "from": "tokenId"
    },
    {
      "to": "mobileNo",
      "from": "mobileNo"
    }
  ],
  "mandatory": true
}$j$::jsonb, updated_at = now()
 WHERE id = '3930f6e6-0452-507f-bbdf-ca5e2c13811e' AND step_code = 'PREP_KOTAK_CKYC_CTX';


 -- RUN ON: api_engine DB
-- Kotak Search ClientCallBackURL -> back to the KYC page (Status is called there)
BEGIN;

UPDATE field_mappings
   SET mapping_config = $j${"sourceType": "STATIC_VALUE", "value": "http://localhost:3002/en/insurelogist/kyc"}$j$::jsonb,
       updated_at = now()
 WHERE id = '68203fc6-7de2-5c70-90ac-3f47c01cb9d7';

SELECT external_field_path, mapping_config FROM field_mappings
 WHERE id = '68203fc6-7de2-5c70-90ac-3f47c01cb9d7';

COMMIT;

-- RUN ON: orchestration-svc DB
-- New workflow MTOR_KYC_STATUS_WF: one step that calls Kotak CKYC Status (nebula87)
BEGIN;

CREATE TEMP TABLE _wf AS SELECT * FROM workflow_dictionary WHERE code = 'MTOR_KYC_WF' LIMIT 1;
UPDATE _wf SET id = md5('wf:MTOR_KYC_STATUS_WF')::uuid::text, code = 'MTOR_KYC_STATUS_WF',
               name = 'Motor Kyc Status Workflow', created_at = now(), updated_at = now();
INSERT INTO workflow_dictionary SELECT * FROM _wf ON CONFLICT (id) DO NOTHING;
DROP TABLE _wf;

INSERT INTO workflow_steps
  (id, workflow_dictionary_id, step_code, step_name, step_type_id, step_order, is_parallel, is_optional, config,
   is_active, is_deleted, created_by, updated_by, created_at, updated_at)
VALUES
  (md5('wf_step:KOTAK_CKYC_STATUS_OVD')::uuid::text, md5('wf:MTOR_KYC_STATUS_WF')::uuid::text,
   'KOTAK_CKYC_STATUS_OVD', 'Kotak CKYC Status (after vKYC)', '9a1b2c44-4d11-4b0b-a111-3eab90102021',
   1, false, false, '{}'::jsonb, true, false, 'system', 'system', now(), now())
ON CONFLICT (id) DO UPDATE SET is_active = true, is_deleted = false, updated_at = now();

INSERT INTO workflow_bindings
  (id, workflow_step_id, binding_type_id, binding_id, environment_id,
   is_active, is_deleted, created_by, updated_by, created_at, updated_at)
VALUES
  (md5('wf_binding:KOTAK_CKYC_STATUS_OVD')::uuid::text, md5('wf_step:KOTAK_CKYC_STATUS_OVD')::uuid::text,
   'a1c9b001-1f55-4f12-9a21-5aef10204041', '5dc0c71d-f066-51d1-b107-1f85dc5162c1',
   '18bbb0bb-828f-4bed-9d3e-cf9d1fb4d8bd', true, false, 'system', 'system', now(), now())
ON CONFLICT (id) DO UPDATE SET binding_id = EXCLUDED.binding_id, is_active = true, is_deleted = false, updated_at = now();

INSERT INTO insurer_workflow_config
  (id, i_registry_id, workflow_id, workflow_step_id,
   is_active, is_deleted, created_by, updated_by, created_at, updated_at)
VALUES
  (md5('iwc:KOTAK_CKYC_STATUS_OVD')::uuid::text, 'bf55a922-22dc-5b90-af92-1065751d059a',
   md5('wf:MTOR_KYC_STATUS_WF')::uuid::text, md5('wf_step:KOTAK_CKYC_STATUS_OVD')::uuid::text,
   true, false, 'system', 'system', now(), now())
ON CONFLICT (id) DO UPDATE SET is_active = true, is_deleted = false, updated_at = now();

SELECT w.code, s.step_code, b.binding_id, c.i_registry_id
  FROM workflow_steps s
  JOIN workflow_dictionary w ON w.id = s.workflow_dictionary_id
  JOIN workflow_bindings b ON b.workflow_step_id = s.id
  JOIN insurer_workflow_config c ON c.workflow_step_id = s.id
 WHERE s.step_code = 'KOTAK_CKYC_STATUS_OVD';

COMMIT;


-- RUN ON: api_engine DB
-- Kotak CKYC SEARCH request: make Gender / names / InputIdType / InputIdNo / ApplicationRefNumber dynamic.
-- (GetRecordType IND/LE and DateOfBirth are already dynamic.)
-- Kotak insurer registry  = bf55a922-22dc-5b90-af92-1065751d059a
-- SEARCH category         = 2a51ba57-0a91-4b08-a4b1-6baeac70605f
-- request direction       = 17af23e2-7c41-4cec-8457-5a4c3b991dbb
BEGIN;

-- Table 1.2 Gender: from the title chosen on the KYC page (Mr. -> M, Mrs./Miss -> F, anything else blank)
UPDATE field_mappings SET mapping_config = $j$
{"sourceType": "USER_INPUT", "sourcePath": "title",
 "transformFn": {"type": "map", "map": {"Mr.": "M", "Mrs.": "F", "Miss": "F", "Ms.": "F"}, "default": ""}}
$j$::jsonb, updated_at = now()
WHERE i_registry_id = 'bf55a922-22dc-5b90-af92-1065751d059a' AND api_category_id = '2a51ba57-0a91-4b08-a4b1-6baeac70605f'
  AND data_direction_id = '17af23e2-7c41-4cec-8457-5a4c3b991dbb' AND external_field_path = 'Gender' AND is_active AND NOT is_deleted;

-- FirstName: company name for Corporate, otherwise the split first name (falls back to the full name)
UPDATE field_mappings SET mapping_config = $j$
{"sourceType": "CONDITIONAL_LOGIC", "conditions": [
  {"when": "EQUALS", "field": "customerType", "equals": "Corporate", "then": {"sourceType": "USER_INPUT", "sourcePath": "companyName"}},
  {"when": "NOT_EMPTY", "field": "ckycFirstName", "then": {"sourceType": "USER_INPUT", "sourcePath": "ckycFirstName"}},
  {"when": "DEFAULT", "then": {"sourceType": "USER_INPUT", "sourcePath": "firstName"}}]}
$j$::jsonb, updated_at = now()
WHERE i_registry_id = 'bf55a922-22dc-5b90-af92-1065751d059a' AND api_category_id = '2a51ba57-0a91-4b08-a4b1-6baeac70605f'
  AND data_direction_id = '17af23e2-7c41-4cec-8457-5a4c3b991dbb' AND external_field_path = 'FirstName' AND is_active AND NOT is_deleted;

-- MiddleName
UPDATE field_mappings SET mapping_config = $j$
{"sourceType": "CONDITIONAL_LOGIC", "conditions": [
  {"when": "EQUALS", "field": "customerType", "equals": "Corporate", "then": {"sourceType": "STATIC_VALUE", "value": ""}},
  {"when": "NOT_EMPTY", "field": "ckycMiddleName", "then": {"sourceType": "USER_INPUT", "sourcePath": "ckycMiddleName"}},
  {"when": "DEFAULT", "then": {"sourceType": "STATIC_VALUE", "value": ""}}]}
$j$::jsonb, updated_at = now()
WHERE i_registry_id = 'bf55a922-22dc-5b90-af92-1065751d059a' AND api_category_id = '2a51ba57-0a91-4b08-a4b1-6baeac70605f'
  AND data_direction_id = '17af23e2-7c41-4cec-8457-5a4c3b991dbb' AND external_field_path = 'MiddleName' AND is_active AND NOT is_deleted;

-- LastName
UPDATE field_mappings SET mapping_config = $j$
{"sourceType": "CONDITIONAL_LOGIC", "conditions": [
  {"when": "EQUALS", "field": "customerType", "equals": "Corporate", "then": {"sourceType": "STATIC_VALUE", "value": ""}},
  {"when": "NOT_EMPTY", "field": "ckycLastName", "then": {"sourceType": "USER_INPUT", "sourcePath": "ckycLastName"}},
  {"when": "DEFAULT", "then": {"sourceType": "STATIC_VALUE", "value": ""}}]}
$j$::jsonb, updated_at = now()
WHERE i_registry_id = 'bf55a922-22dc-5b90-af92-1065751d059a' AND api_category_id = '2a51ba57-0a91-4b08-a4b1-6baeac70605f'
  AND data_direction_id = '17af23e2-7c41-4cec-8457-5a4c3b991dbb' AND external_field_path = 'LastName' AND is_active AND NOT is_deleted;

-- Table 1.1 InputIdType: follows the proof type chosen on the KYC page
UPDATE field_mappings SET mapping_config = $j$
{"sourceType": "USER_INPUT", "sourcePath": "documentType",
 "transformFn": {"type": "map", "map": {"pan": "C", "aadhaar": "E", "voterid": "B", "dl": "D", "passport": "A", "ckyc": "Z"}, "default": "C"}}
$j$::jsonb, updated_at = now()
WHERE i_registry_id = 'bf55a922-22dc-5b90-af92-1065751d059a' AND api_category_id = '2a51ba57-0a91-4b08-a4b1-6baeac70605f'
  AND data_direction_id = '17af23e2-7c41-4cec-8457-5a4c3b991dbb' AND external_field_path = 'InputIdType' AND is_active AND NOT is_deleted;

-- InputIdNo: the number for that same proof type (Aadhaar = last 4 digits)
UPDATE field_mappings SET mapping_config = $j$
{"sourceType": "CONDITIONAL_LOGIC", "conditions": [
  {"when": "EQUALS", "field": "documentType", "equals": "aadhaar",
   "then": {"sourceType": "USER_INPUT", "sourcePath": "aadharNo", "transformFn": {"type": "regex_replace", "pattern": "^\\d{8}", "replacement": ""}}},
  {"when": "EQUALS", "field": "documentType", "equals": "voterid", "then": {"sourceType": "USER_INPUT", "sourcePath": "voterID"}},
  {"when": "EQUALS", "field": "documentType", "equals": "dl", "then": {"sourceType": "USER_INPUT", "sourcePath": "DLNo"}},
  {"when": "EQUALS", "field": "documentType", "equals": "passport", "then": {"sourceType": "USER_INPUT", "sourcePath": "passportNo"}},
  {"when": "DEFAULT", "then": {"sourceType": "USER_INPUT", "sourcePath": "panNo"}}]}
$j$::jsonb, updated_at = now()
WHERE i_registry_id = 'bf55a922-22dc-5b90-af92-1065751d059a' AND api_category_id = '2a51ba57-0a91-4b08-a4b1-6baeac70605f'
  AND data_direction_id = '17af23e2-7c41-4cec-8457-5a4c3b991dbb' AND external_field_path = 'InputIdNo' AND is_active AND NOT is_deleted;

-- ApplicationRefNumber: entity id, or a generated UUID if the page has none
UPDATE field_mappings SET mapping_config = $j$
{"sourceType": "CONDITIONAL_LOGIC", "conditions": [
  {"when": "NOT_EMPTY", "field": "entityId", "then": {"sourceType": "USER_INPUT", "sourcePath": "entityId"}},
  {"when": "DEFAULT", "then": {"sourceType": "INTERNAL_GENERATION", "generationType": "UUID_V4"}}]}
$j$::jsonb, updated_at = now()
WHERE i_registry_id = 'bf55a922-22dc-5b90-af92-1065751d059a' AND api_category_id = '2a51ba57-0a91-4b08-a4b1-6baeac70605f'
  AND data_direction_id = '17af23e2-7c41-4cec-8457-5a4c3b991dbb' AND external_field_path = 'ApplicationRefNumber' AND is_active AND NOT is_deleted;

-- check: expect 7 rows
SELECT external_field_path, left(mapping_config::text, 90) AS cfg
FROM field_mappings
WHERE i_registry_id = 'bf55a922-22dc-5b90-af92-1065751d059a' AND api_category_id = '2a51ba57-0a91-4b08-a4b1-6baeac70605f'
  AND data_direction_id = '17af23e2-7c41-4cec-8457-5a4c3b991dbb' AND is_active AND NOT is_deleted
  AND external_field_path IN ('Gender','FirstName','MiddleName','LastName','InputIdType','InputIdNo','ApplicationRefNumber')
ORDER BY 1;

COMMIT;

BEGIN;

INSERT INTO field_mappings
  (id, field_id, i_registry_id, api_category_id, external_field_path, data_direction_id,
   transform_fn_id, is_external_only_field, mapping_config,
   is_array_mapping, array_depth, version, is_active, is_deleted,
   created_by, updated_by, created_at, updated_at)
VALUES
  ('15b75d90-3c21-5328-90a1-b31ba2366d84', NULL,
   'bf55a922-22dc-5b90-af92-1065751d059a',
   'f6d3f66d-a74b-437e-9cca-f31e38a757ca',
   'PartnerBPOSLoginId',
   '17af23e2-7c41-4cec-8457-5a4c3b991dbb',
   NULL, false,
   '{"sourceType": "STATIC_VALUE", "value": "3224530000"}'::jsonb,
   false, 0, '1.0', true, false, 'system', 'system', now(), now())
ON CONFLICT (id) DO UPDATE
  SET mapping_config = EXCLUDED.mapping_config,
      is_active = true, is_deleted = false, updated_at = now();

SELECT external_field_path, mapping_config
FROM field_mappings
WHERE i_registry_id = 'bf55a922-22dc-5b90-af92-1065751d059a'
  AND api_category_id = 'f6d3f66d-a74b-437e-9cca-f31e38a757ca'
  AND data_direction_id = '17af23e2-7c41-4cec-8457-5a4c3b991dbb'
  AND is_active AND NOT is_deleted
ORDER BY 1;

COMMIT;

UPDATE field_mappings
   SET is_active = false, is_deleted = true, updated_at = now()
 WHERE i_registry_id = 'bf55a922-22dc-5b90-af92-1065751d059a'
   AND external_field_path LIKE 'policyHolder.identification[1]%';