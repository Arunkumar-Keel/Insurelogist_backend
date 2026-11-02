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