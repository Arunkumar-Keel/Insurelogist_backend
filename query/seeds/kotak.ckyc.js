#!/usr/bin/env node
/**
 * kotak.ckyc.seed.js - one-file seed for the Zurich Kotak CKYC flow (UAT)
 *
 *   MTOR_KYC_WF          : KOTAK_CKYC_SEARCH  (service token is fetched inside the call, Kotak sends the OTP)
 *   MTOR_KYC_STATUS_WF   : KOTAK_CKYC_STATUS_OVD  (Status call when the customer is back from the vKYC page)
 *   MTOR_VALIDATE_OTP_WF : PREP_KOTAK_CKYC_CTX -> KOTAK_CKYC_VERIFY -> KOTAK_CKYC_STATUS
 *   Search fails / no PAN / OTP fails : Kotak's vKYCURL is mapped to KYC_Redirection_URL (UI redirects to OVD)
 *   After vKYC Kotak redirects to FRONTEND_KYC_URL (set in the KOTAK block below); the page runs MTOR_KYC_STATUS_WF.
 *   Other server: edit FRONTEND_KYC_URL (+ the URLs / secrets) below, or set API_DB_URL / ORCH_DB_URL env vars.
 *
 * Steps 00 remove the rows of the earlier manual CKYC SQL (old md5 ids only; the new rows and the
 * Kotak quote rows are never touched). Every other step is an upsert, so the script is safe to re-run.
 *
 * ALL Kotak configuration is in the KOTAK block right below (login id, URLs, keys, redirect URLs).
 * Edit the values there, run the seed, nothing else to configure. The secret + token password are written into
 * api_endpoints.auth_config.kotakCkyc (so kotak-ckyc-crypto.ts must read them from there - see its resolve function);
 * environment variables KOTAK_CKYC_CLIENT_SECRET / KOTAK_CKYC_TOKEN_PASSWORD still work as a fallback.
 *
 * Prerequisites
 *   1. Quote seed + base data already loaded (insurer Kotak, categories, environments, workflow dictionary).
 *   2. npm package `pg`:   pnpm add -D -w pg
 *
 * Usage
 *   node kotak.ckyc.seed.js                 run everything
 *   node kotak.ckyc.seed.js --dry-run       list the steps, touch nothing
 *   node kotak.ckyc.seed.js --only=api      run only one DB: api | orch
 *   node kotak.ckyc.seed.js --continue      keep going after a failed step
 */
"use strict";

// ----------------------------- CONFIG --------------------------------------
const DB_URLS = {
  api: process.env.API_DB_URL || "postgresql://postgres:postgres@localhost:5432/api_engine",
  orch: process.env.ORCH_DB_URL || "postgresql://postgres:postgres@localhost:5432/orchestration-svc",
};
const OPTIONAL_DB = new Set([]);

// ----------------------------- KOTAK CONFIG (edit here) --------------------
const KOTAK = {
  // ===================== REDIRECT URL - CHANGE FOR EACH SERVER =====================
  // Kotak sends the customer back to this FRONTEND page after the vKYC/OVD page. The KYC page then calls
  // the Status API: KYCSuccess -> goes on to the proposal page, anything else -> stays on this KYC page.
  FRONTEND_KYC_URL: "http://localhost:3002/en/insurelogist/kyc",
  // =================================================================================

  // from the Zurich Kotak CKYC UAT collection
  PARTNER_BPOS_LOGIN_ID: "3224530000",
  AUTH_CLIENT_SECRET: "aNLCNDpI48PPP7I7Pk7wrYilZQZskMoN",   // AES key for Search / Verify / Status
  TOKEN_PASSWORD: "Everguard@123",                          // service-token API password
  TOKEN_URL: "https://uatbposapi.zurichkotak.com/BPOS_USER_SERVICE/wsUserManagementServices.svc/Fn_Get_Service_Access_Token_For_User",
  SEARCH_URL: "https://orbit.zurichkotak.com/v1/nebula85-uat",   // CKYC search (sends the OTP)
  VERIFY_URL: "https://orbit.zurichkotak.com/v1/nebula86-uat",   // verify OTP
  STATUS_URL: "https://orbit.zurichkotak.com/v1/nebula87-uat",   // final CKYC status
  API_KEY_SEARCH: "ohm8BfnH553WGHO7EZyFd6WR1H6xqUEC893AWWpF",
  API_KEY_VERIFY: "o5wqlOVTup4Qn95b6lYnr7Y3DxS0PGPT5oDow35W",
  API_KEY_STATUS: "rxU3uGnK7I1Ow4AEd7r1K9mi5xCnvpJM2KaGePNR",

};
// ---------------------------------------------------------------------------

// placeholder -> value, applied to every SQL statement by render()
const SECRETS = {
  __KOTAK_CKYC_APIKEY_SEARCH__: KOTAK.API_KEY_SEARCH,
  __KOTAK_CKYC_APIKEY_VERIFY__: KOTAK.API_KEY_VERIFY,
  __KOTAK_CKYC_APIKEY_STATUS__: KOTAK.API_KEY_STATUS,
  __PARTNER_LOGIN_ID__: KOTAK.PARTNER_BPOS_LOGIN_ID,
  __CLIENT_SECRET__: KOTAK.AUTH_CLIENT_SECRET,
  __TOKEN_PASSWORD__: KOTAK.TOKEN_PASSWORD,
  __TOKEN_URL__: KOTAK.TOKEN_URL,
  __SEARCH_URL__: KOTAK.SEARCH_URL,
  __VERIFY_URL__: KOTAK.VERIFY_URL,
  __STATUS_URL__: KOTAK.STATUS_URL,
  __FRONTEND_KYC_URL__: KOTAK.FRONTEND_KYC_URL,
};
// ---------------------------------------------------------------------------

const args = process.argv.slice(2);
const DRY = args.includes("--dry-run");
const KEEP_GOING = args.includes("--continue");
const ONLY = (args.find((a) => a.startsWith("--only=")) || "").split("=")[1];

const STEPS = [
  {
    db: 'orch',
    name: '00 cleanup: old manual CKYC steps',
    sql: `
DELETE FROM workflow_step_instances WHERE workflow_step_id IN (md5('wf_step:KOTAK_CKYC_SEARCH')::uuid::text, md5('wf_step:KOTAK_CKYC_STATUS')::uuid::text, md5('ckyc:step:search')::uuid::text);
DELETE FROM insurer_workflow_config
 WHERE id IN (md5('iwc:KOTAK_CKYC_SEARCH')::uuid::text, md5('iwc:KOTAK_CKYC_STATUS')::uuid::text, md5('ckyc:iwc:search')::uuid::text)
    OR workflow_step_id IN (md5('wf_step:KOTAK_CKYC_SEARCH')::uuid::text, md5('wf_step:KOTAK_CKYC_STATUS')::uuid::text, md5('ckyc:step:search')::uuid::text);
DELETE FROM workflow_bindings
 WHERE id IN (md5('wf_binding:KOTAK_CKYC_SEARCH')::uuid::text, md5('wf_binding:KOTAK_CKYC_STATUS')::uuid::text, md5('ckyc:binding:search')::uuid::text)
    OR workflow_step_id IN (md5('wf_step:KOTAK_CKYC_SEARCH')::uuid::text, md5('wf_step:KOTAK_CKYC_STATUS')::uuid::text, md5('ckyc:step:search')::uuid::text);
DELETE FROM workflow_steps WHERE id IN (md5('wf_step:KOTAK_CKYC_SEARCH')::uuid::text, md5('wf_step:KOTAK_CKYC_STATUS')::uuid::text, md5('ckyc:step:search')::uuid::text);
`,
  },
  {
    db: 'api',
    name: '00 cleanup: old manual CKYC rows',
    sql: `
DELETE FROM field_mappings
 WHERE i_registry_id = 'bf55a922-22dc-5b90-af92-1065751d059a'
   AND id IN (
     SELECT md5('kotak-ckyc-req-' || p)::uuid::text FROM unnest(ARRAY[
       'InputIdNo','InputIdType','DateOfBirth','CustMobileNum','CustEmailId','GetRecordType','IsConsentFlag','SourceApplication',
       'ApplicationRefNumber','ApplicationFormNo','TokenId','FirstName','MiddleName','LastName','Gender','APITag','KYCNumber',
       'Pincode','BirthYear','CustomerId','ProposalNumber','ClientCallBackURL']) AS p
     UNION SELECT md5('ckyc:req:' || p)::uuid::text FROM unnest(ARRAY[
       'GetRecordType','InputIdType','InputIdNo','Gender','FirstName','LastName','DateOfBirth','BirthYear','Pincode','CustMobileNum',
       'CustEmailId','SourceApplication','IsConsentFlag','ApplicationRefNumber','ClientCallBackURL','ApplicationFormNo','KYCNumber',
       'TokenId','MiddleName','APITag','CustomerId','ProposalNumber']) AS p
     UNION SELECT md5('ckyc:res:' || p)::uuid::text FROM unnest(ARRAY[
       'proccessStatus','KYC_Redirection_URL','ckycMessage','ckycTokenId']) AS p
     UNION SELECT md5(s)::uuid::text FROM unnest(ARRAY[
       'kotak-ckyc-status-req-TokenId','kotak-ckyc-search-res-TokenId',
       'kotak-ckyc-status-res-proccessStatus','kotak-ckyc-status-res-ovd']) AS s
   );

DELETE FROM api_operations
 WHERE id IN (md5('api_operation:KOTAK_CKYC_SEARCH')::uuid::text, md5('api_operation:KOTAK_CKYC_STATUS')::uuid::text, md5('ckyc:op:search')::uuid::text)
    OR api_registry_id IN (SELECT id FROM api_registry WHERE code = 'KOTAK_CKYC');

DELETE FROM api_endpoints
 WHERE id IN (md5('api_endpoint:KOTAK_CKYC_SEARCH')::uuid::text, md5('api_endpoint:KOTAK_CKYC_STATUS')::uuid::text, md5('ckyc:ep:search')::uuid::text)
    OR api_registry_id IN (SELECT id FROM api_registry WHERE code = 'KOTAK_CKYC');

DELETE FROM api_registry
 WHERE code = 'KOTAK_CKYC'
    OR id IN (md5('api_registry:KOTAK_CKYC')::uuid::text, md5('ckyc:registry')::uuid::text);

DELETE FROM api_engine_key_value_store
 WHERE id IN (md5('kotak-ckyc-auth-type')::uuid::text, md5('ckyc:auth-type')::uuid::text)
    OR code = 'CKYC_AES_CBC'
    OR (code = 'KOTAK_CKYC_AES' AND id <> '2048eded-f133-5285-8240-3f3c62148b82');
`,
  },
  {
    db: 'api',
    name: '01 auth type KOTAK_CKYC_AES',
    sql: `
INSERT INTO api_engine_key_value_store
  (id, category_id, key_name, code, parent_key_id, metadata, is_active, is_deleted, created_by, updated_by, created_at, updated_at)
VALUES
  ('2048eded-f133-5285-8240-3f3c62148b82', 'ef8a0c48-46d2-4d77-a964-054b4dcf7385', 'Kotak CKYC AES', 'KOTAK_CKYC_AES', NULL, NULL, true, false, 'system', 'system', now(), now())
ON CONFLICT (id) DO UPDATE SET code = EXCLUDED.code, key_name = EXCLUDED.key_name, is_active = true, is_deleted = false, updated_at = now();
`,
  },
  {
    db: 'api',
    name: '02 api_registry (search / verify / status)',
    sql: `
INSERT INTO api_registry
  (id, i_registry_id, name, code, g_product_id, g_sub_product_id, variant_id, description, api_status_id,
   is_active, is_deleted, created_by, updated_by, created_at, updated_at)
VALUES
  ('f056532c-c105-55fc-abdc-2e278e463b67', 'bf55a922-22dc-5b90-af92-1065751d059a', 'Kotak CKYC Search', 'KOTAK_CKYC_SEARCH', '683ce302-7eae-404c-ae21-21059d07a283', NULL, NULL, 'Kotak CKYC search - triggers OTP (nebula85)', 'a46a7b1c-e5b9-49ca-9832-08da7c80574b', true, false, 'system', 'system', now(), now()),
  ('de0e2a5f-375f-54d5-afec-5f8432ff155b', 'bf55a922-22dc-5b90-af92-1065751d059a', 'Kotak CKYC Verify OTP', 'KOTAK_CKYC_VERIFY', '683ce302-7eae-404c-ae21-21059d07a283', NULL, NULL, 'Kotak CKYC verify OTP (nebula86)', 'a46a7b1c-e5b9-49ca-9832-08da7c80574b', true, false, 'system', 'system', now(), now()),
  ('32cbd906-305e-5af7-8dc6-2d6440c8c27a', 'bf55a922-22dc-5b90-af92-1065751d059a', 'Kotak CKYC Status', 'KOTAK_CKYC_STATUS', '683ce302-7eae-404c-ae21-21059d07a283', NULL, NULL, 'Kotak CKYC status by TokenId (nebula87, body not encrypted)', 'a46a7b1c-e5b9-49ca-9832-08da7c80574b', true, false, 'system', 'system', now(), now())
ON CONFLICT (id) DO UPDATE SET name = EXCLUDED.name, code = EXCLUDED.code, description = EXCLUDED.description, is_active = true, is_deleted = false, updated_at = now();
`,
  },
  {
    db: 'api',
    name: '03 api_endpoints (auth_config.kotakCkyc, fresh token per call)',
    sql: `
INSERT INTO api_endpoints
  (id, api_registry_id, environment_id, endpoint_url, protocol_id, auth_type_id, auth_config, timeout_ms,
   is_active, is_deleted, created_by, updated_by, created_at, updated_at)
VALUES
  ('2829bf68-c3be-5e61-b2d7-8ca57b140ffb', 'f056532c-c105-55fc-abdc-2e278e463b67', '1f61604e-26d2-41ad-806f-41361b4f4cc5', '__SEARCH_URL__', '8a63859b-d0d1-4ae9-a35a-8441cf5d3406', '2048eded-f133-5285-8240-3f3c62148b82',
   $j\${
  "kotakCkyc": {
    "tokenUrl": "__TOKEN_URL__",
    "loginId": "__PARTNER_LOGIN_ID__",
    "clientSecret": "__CLIENT_SECRET__",
    "tokenPassword": "__TOKEN_PASSWORD__",
    "encryptBody": true,
    "tokenTtlSeconds": 0
  }
}$j$::jsonb,
   30000, true, false, 'system', 'system', now(), now()),
  ('34c37b8f-94a5-57ee-ab81-90f59cc192e5', 'de0e2a5f-375f-54d5-afec-5f8432ff155b', '1f61604e-26d2-41ad-806f-41361b4f4cc5', '__VERIFY_URL__', '8a63859b-d0d1-4ae9-a35a-8441cf5d3406', '2048eded-f133-5285-8240-3f3c62148b82',
   $j\${
  "kotakCkyc": {
    "tokenUrl": "__TOKEN_URL__",
    "loginId": "__PARTNER_LOGIN_ID__",
    "clientSecret": "__CLIENT_SECRET__",
    "tokenPassword": "__TOKEN_PASSWORD__",
    "encryptBody": true,
    "tokenTtlSeconds": 0
  }
}$j$::jsonb,
   30000, true, false, 'system', 'system', now(), now()),
  ('2ee05204-8832-5517-b9c8-bd915fe1a8ec', '32cbd906-305e-5af7-8dc6-2d6440c8c27a', '1f61604e-26d2-41ad-806f-41361b4f4cc5', '__STATUS_URL__', '8a63859b-d0d1-4ae9-a35a-8441cf5d3406', '2048eded-f133-5285-8240-3f3c62148b82',
   $j\${
  "kotakCkyc": {
    "tokenUrl": "__TOKEN_URL__",
    "loginId": "__PARTNER_LOGIN_ID__",
    "clientSecret": "__CLIENT_SECRET__",
    "tokenPassword": "__TOKEN_PASSWORD__",
    "encryptBody": false,
    "tokenTtlSeconds": 0
  }
}$j$::jsonb,
   30000, true, false, 'system', 'system', now(), now())
ON CONFLICT (id) DO UPDATE SET endpoint_url = EXCLUDED.endpoint_url, auth_type_id = EXCLUDED.auth_type_id, auth_config = EXCLUDED.auth_config, updated_at = now();
`,
  },
  {
    db: 'api',
    name: '04 request schemas',
    sql: `
INSERT INTO schemas
  (id, name, g_product_id, g_sub_product_id, api_category_id, schema_type_id, version,
   json_schema, compatibility_mode_id, effective_from, effective_to,
   is_active, is_deleted, created_by, updated_by, created_at, updated_at)
VALUES
  ('21760027-9b7e-5a08-a0aa-dceffa651d53', 'KOTAK_CKYC_SEARCH_REQ', '683ce302-7eae-404c-ae21-21059d07a283', NULL, '2a51ba57-0a91-4b08-a4b1-6baeac70605f', '17af23e2-7c41-4cec-8457-5a4c3b991dbb', '1.0',
   $json$
{
  "type": "object",
  "title": "KOTAK_CKYC_SEARCH_REQUEST",
  "required": [
    "PartnerRequestId",
    "CustMobileNum",
    "GetRecordType"
  ],
  "properties": {
    "PartnerRequestId": {
      "type": "string"
    },
    "TokenId": {
      "type": "string"
    },
    "FirstName": {
      "type": "string"
    },
    "MiddleName": {
      "type": "string"
    },
    "LastName": {
      "type": "string"
    },
    "Gender": {
      "type": "string"
    },
    "ApplicationFormNo": {
      "type": "string"
    },
    "APITag": {
      "type": "string"
    },
    "KYCNumber": {
      "type": "string"
    },
    "Pincode": {
      "type": "string"
    },
    "BirthYear": {
      "type": "string"
    },
    "CustomerId": {
      "type": "string"
    },
    "ProposalNumber": {
      "type": "string"
    },
    "CustMobileNum": {
      "type": "string"
    },
    "CustEmailId": {
      "type": "string"
    },
    "ClientCallBackURL": {
      "type": "string"
    },
    "IsConsentFlag": {
      "type": "string"
    },
    "GetRecordType": {
      "type": "string"
    },
    "InputIdNo": {
      "type": "string"
    },
    "InputIdType": {
      "type": "string"
    },
    "DateOfBirth": {
      "type": "string"
    },
    "SourceApplication": {
      "type": "string"
    },
    "ApplicationRefNumber": {
      "type": "string"
    }
  }
}
$json$, NULL, now(), NULL, true, false, 'system', 'system', now(), now()),
  ('4250e1be-c110-5a69-91b4-a870c60f2f7d', 'KOTAK_CKYC_VERIFY_REQ', '683ce302-7eae-404c-ae21-21059d07a283', NULL, '4ee5df2d-3db9-4402-83e3-22ed74292e6e', '17af23e2-7c41-4cec-8457-5a4c3b991dbb', '1.0',
   $json$
{
  "type": "object",
  "title": "KOTAK_CKYC_VERIFY_REQUEST",
  "required": [
    "PartnerRequestId",
    "vCustomerMobileNumber",
    "OTPNumber"
  ],
  "properties": {
    "PartnerRequestId": {
      "type": "string"
    },
    "vCustomerMobileNumber": {
      "type": "string"
    },
    "Isproprioter": {
      "type": "string"
    },
    "IsConsent": {
      "type": "string"
    },
    "OTPNumber": {
      "type": "string"
    }
  }
}
$json$, NULL, now(), NULL, true, false, 'system', 'system', now(), now()),
  ('5a561387-dad4-5953-a7a2-6a1818d219db', 'KOTAK_CKYC_STATUS_REQ', '683ce302-7eae-404c-ae21-21059d07a283', NULL, 'f6d3f66d-a74b-437e-9cca-f31e38a757ca', '17af23e2-7c41-4cec-8457-5a4c3b991dbb', '1.0',
   $json$
{
  "type": "object",
  "title": "KOTAK_CKYC_STATUS_REQUEST",
  "required": [
    "TokenId",
    "PartnerRequestId"
  ],
  "properties": {
    "TokenId": {
      "type": "string"
    },
    "PartnerRequestId": {
      "type": "string"
    }
  }
}
$json$, NULL, now(), NULL, true, false, 'system', 'system', now(), now())
ON CONFLICT (id) DO UPDATE SET json_schema = EXCLUDED.json_schema, is_active = true, is_deleted = false, updated_at = now();
`,
  },
  {
    db: 'api',
    name: '05 api_operations (x-api-key per call)',
    sql: `
INSERT INTO api_operations
  (id, api_registry_id, api_endpoint_id, operation_code, api_category_id,
   protocol_id, http_method_id, path_template,
   request_schema_id, response_schema_id, headers_config, version,
   requires_encryption, is_active, is_deleted,
   created_by, updated_by, created_at, updated_at)
VALUES
  ('d651e9a7-c139-575a-a901-f007504bfbbb', 'f056532c-c105-55fc-abdc-2e278e463b67', '2829bf68-c3be-5e61-b2d7-8ca57b140ffb', 'KOTAK_CKYC_SEARCH', '2a51ba57-0a91-4b08-a4b1-6baeac70605f', '8a63859b-d0d1-4ae9-a35a-8441cf5d3406', 'e7c274fe-8eaf-4e16-a6cf-7f5353749b3f', NULL,
   '21760027-9b7e-5a08-a0aa-dceffa651d53', NULL,
   $j\${
  "Content-Type": "application/json",
  "x-api-key": "__KOTAK_CKYC_APIKEY_SEARCH__"
}$j$::jsonb,
   '1.0', false, true, false, 'system', 'system', now(), now()),
  ('baae0553-a5ff-5f55-8003-f5be7845c668', 'de0e2a5f-375f-54d5-afec-5f8432ff155b', '34c37b8f-94a5-57ee-ab81-90f59cc192e5', 'KOTAK_CKYC_VERIFY', '4ee5df2d-3db9-4402-83e3-22ed74292e6e', '8a63859b-d0d1-4ae9-a35a-8441cf5d3406', 'e7c274fe-8eaf-4e16-a6cf-7f5353749b3f', NULL,
   '4250e1be-c110-5a69-91b4-a870c60f2f7d', NULL,
   $j\${
  "Content-Type": "application/json",
  "x-api-key": "__KOTAK_CKYC_APIKEY_VERIFY__"
}$j$::jsonb,
   '1.0', false, true, false, 'system', 'system', now(), now()),
  ('5dc0c71d-f066-51d1-b107-1f85dc5162c1', '32cbd906-305e-5af7-8dc6-2d6440c8c27a', '2ee05204-8832-5517-b9c8-bd915fe1a8ec', 'KOTAK_CKYC_STATUS', 'f6d3f66d-a74b-437e-9cca-f31e38a757ca', '8a63859b-d0d1-4ae9-a35a-8441cf5d3406', 'e7c274fe-8eaf-4e16-a6cf-7f5353749b3f', NULL,
   '5a561387-dad4-5953-a7a2-6a1818d219db', NULL,
   $j\${
  "Content-Type": "application/json",
  "x-api-key": "__KOTAK_CKYC_APIKEY_STATUS__"
}$j$::jsonb,
   '1.0', false, true, false, 'system', 'system', now(), now())
ON CONFLICT (id) DO UPDATE SET api_endpoint_id = EXCLUDED.api_endpoint_id, operation_code = EXCLUDED.operation_code, api_category_id = EXCLUDED.api_category_id,
  headers_config = EXCLUDED.headers_config, request_schema_id = EXCLUDED.request_schema_id, is_active = true, is_deleted = false, updated_at = now();
`,
  },
  {
    db: 'api',
    name: '06 KOTAK_CKYC_SEARCH request mappings (23)',
    sql: `
INSERT INTO field_mappings
  (id, field_id, i_registry_id, api_category_id, external_field_path, data_direction_id,
   transform_fn_id, is_external_only_field, mapping_config,
   is_array_mapping, array_depth, version, is_active, is_deleted,
   created_by, updated_by, created_at, updated_at)
VALUES
  ('c1bb9e07-d55f-56d3-bbdd-b0d0845d88f5', NULL, 'bf55a922-22dc-5b90-af92-1065751d059a', '2a51ba57-0a91-4b08-a4b1-6baeac70605f', 'PartnerRequestId', '17af23e2-7c41-4cec-8457-5a4c3b991dbb', NULL, false,
   $j\${
  "sourceType": "INTERNAL_GENERATION",
  "generationType": "UUID_V4_NO_HYPHENS"
}$j$::jsonb,
   false, 0, '1.0', true, false, 'system', 'system', now(), now()),
  ('24e4900e-586e-543f-ba90-217b8fe20902', NULL, 'bf55a922-22dc-5b90-af92-1065751d059a', '2a51ba57-0a91-4b08-a4b1-6baeac70605f', 'TokenId', '17af23e2-7c41-4cec-8457-5a4c3b991dbb', NULL, false,
   $j\${
  "sourceType": "STATIC_VALUE",
  "value": ""
}$j$::jsonb,
   false, 0, '1.0', true, false, 'system', 'system', now(), now()),
  ('60856a07-65f2-57f6-906e-e4867379c609', NULL, 'bf55a922-22dc-5b90-af92-1065751d059a', '2a51ba57-0a91-4b08-a4b1-6baeac70605f', 'FirstName', '17af23e2-7c41-4cec-8457-5a4c3b991dbb', NULL, false,
   $j\${
  "sourceType": "CONDITIONAL_LOGIC",
  "conditions": [
    {
      "when": "EQUALS",
      "field": "customerType",
      "equals": "Corporate",
      "then": {
        "sourceType": "USER_INPUT",
        "sourcePath": "companyName"
      }
    },
    {
      "when": "NOT_EMPTY",
      "field": "ckycFirstName",
      "then": {
        "sourceType": "USER_INPUT",
        "sourcePath": "ckycFirstName"
      }
    },
    {
      "when": "DEFAULT",
      "then": {
        "sourceType": "USER_INPUT",
        "sourcePath": "firstName"
      }
    }
  ]
}$j$::jsonb,
   false, 0, '1.0', true, false, 'system', 'system', now(), now()),
  ('a419e329-f305-5a21-8b87-e88374ecede1', NULL, 'bf55a922-22dc-5b90-af92-1065751d059a', '2a51ba57-0a91-4b08-a4b1-6baeac70605f', 'MiddleName', '17af23e2-7c41-4cec-8457-5a4c3b991dbb', NULL, false,
   $j\${
  "sourceType": "CONDITIONAL_LOGIC",
  "conditions": [
    {
      "when": "EQUALS",
      "field": "customerType",
      "equals": "Corporate",
      "then": {
        "sourceType": "STATIC_VALUE",
        "value": ""
      }
    },
    {
      "when": "NOT_EMPTY",
      "field": "ckycMiddleName",
      "then": {
        "sourceType": "USER_INPUT",
        "sourcePath": "ckycMiddleName"
      }
    },
    {
      "when": "DEFAULT",
      "then": {
        "sourceType": "STATIC_VALUE",
        "value": ""
      }
    }
  ]
}$j$::jsonb,
   false, 0, '1.0', true, false, 'system', 'system', now(), now()),
  ('9f1bd81a-ac57-5526-a732-c0266c24c11f', NULL, 'bf55a922-22dc-5b90-af92-1065751d059a', '2a51ba57-0a91-4b08-a4b1-6baeac70605f', 'LastName', '17af23e2-7c41-4cec-8457-5a4c3b991dbb', NULL, false,
   $j\${
  "sourceType": "CONDITIONAL_LOGIC",
  "conditions": [
    {
      "when": "EQUALS",
      "field": "customerType",
      "equals": "Corporate",
      "then": {
        "sourceType": "STATIC_VALUE",
        "value": ""
      }
    },
    {
      "when": "NOT_EMPTY",
      "field": "ckycLastName",
      "then": {
        "sourceType": "USER_INPUT",
        "sourcePath": "ckycLastName"
      }
    },
    {
      "when": "DEFAULT",
      "then": {
        "sourceType": "STATIC_VALUE",
        "value": ""
      }
    }
  ]
}$j$::jsonb,
   false, 0, '1.0', true, false, 'system', 'system', now(), now()),
  ('e3210f06-df22-54b0-8d96-030fcd689fbd', NULL, 'bf55a922-22dc-5b90-af92-1065751d059a', '2a51ba57-0a91-4b08-a4b1-6baeac70605f', 'Gender', '17af23e2-7c41-4cec-8457-5a4c3b991dbb', NULL, false,
   $j\${
  "sourceType": "USER_INPUT",
  "sourcePath": "title",
  "transformFn": {
    "type": "map",
    "map": {
      "Mr.": "M",
      "Mrs.": "F",
      "Miss": "F",
      "Ms.": "F"
    },
    "default": ""
  }
}$j$::jsonb,
   false, 0, '1.0', true, false, 'system', 'system', now(), now()),
  ('7bc0ffb6-2984-5d5d-bfdf-f749da2d8e86', NULL, 'bf55a922-22dc-5b90-af92-1065751d059a', '2a51ba57-0a91-4b08-a4b1-6baeac70605f', 'ApplicationFormNo', '17af23e2-7c41-4cec-8457-5a4c3b991dbb', NULL, false,
   $j\${
  "sourceType": "STATIC_VALUE",
  "value": ""
}$j$::jsonb,
   false, 0, '1.0', true, false, 'system', 'system', now(), now()),
  ('64fe20bb-b555-547d-a356-379bb8412b2b', NULL, 'bf55a922-22dc-5b90-af92-1065751d059a', '2a51ba57-0a91-4b08-a4b1-6baeac70605f', 'APITag', '17af23e2-7c41-4cec-8457-5a4c3b991dbb', NULL, false,
   $j\${
  "sourceType": "STATIC_VALUE",
  "value": ""
}$j$::jsonb,
   false, 0, '1.0', true, false, 'system', 'system', now(), now()),
  ('8245a32b-9c00-5986-9c1d-62c05eb79240', NULL, 'bf55a922-22dc-5b90-af92-1065751d059a', '2a51ba57-0a91-4b08-a4b1-6baeac70605f', 'KYCNumber', '17af23e2-7c41-4cec-8457-5a4c3b991dbb', NULL, false,
   $j\${
  "sourceType": "STATIC_VALUE",
  "value": ""
}$j$::jsonb,
   false, 0, '1.0', true, false, 'system', 'system', now(), now()),
  ('67d6ccea-a07c-5b4b-8b81-65e0a3c9f9a0', NULL, 'bf55a922-22dc-5b90-af92-1065751d059a', '2a51ba57-0a91-4b08-a4b1-6baeac70605f', 'Pincode', '17af23e2-7c41-4cec-8457-5a4c3b991dbb', NULL, false,
   $j\${
  "sourceType": "STATIC_VALUE",
  "value": ""
}$j$::jsonb,
   false, 0, '1.0', true, false, 'system', 'system', now(), now()),
  ('679e7087-bf03-5596-83c6-01fdea198763', NULL, 'bf55a922-22dc-5b90-af92-1065751d059a', '2a51ba57-0a91-4b08-a4b1-6baeac70605f', 'BirthYear', '17af23e2-7c41-4cec-8457-5a4c3b991dbb', NULL, false,
   $j\${
  "sourceType": "STATIC_VALUE",
  "value": ""
}$j$::jsonb,
   false, 0, '1.0', true, false, 'system', 'system', now(), now()),
  ('36052631-01a5-5bb9-9e1b-48ba9d9349ff', NULL, 'bf55a922-22dc-5b90-af92-1065751d059a', '2a51ba57-0a91-4b08-a4b1-6baeac70605f', 'CustomerId', '17af23e2-7c41-4cec-8457-5a4c3b991dbb', NULL, false,
   $j\${
  "sourceType": "STATIC_VALUE",
  "value": ""
}$j$::jsonb,
   false, 0, '1.0', true, false, 'system', 'system', now(), now()),
  ('67f26534-55c8-50fe-90ee-29b106ca2a95', NULL, 'bf55a922-22dc-5b90-af92-1065751d059a', '2a51ba57-0a91-4b08-a4b1-6baeac70605f', 'ProposalNumber', '17af23e2-7c41-4cec-8457-5a4c3b991dbb', NULL, false,
   $j\${
  "sourceType": "STATIC_VALUE",
  "value": ""
}$j$::jsonb,
   false, 0, '1.0', true, false, 'system', 'system', now(), now()),
  ('84e23b40-e40b-5b1c-8dba-40da6abf6581', NULL, 'bf55a922-22dc-5b90-af92-1065751d059a', '2a51ba57-0a91-4b08-a4b1-6baeac70605f', 'CustMobileNum', '17af23e2-7c41-4cec-8457-5a4c3b991dbb', NULL, false,
   $j\${
  "sourceType": "USER_INPUT",
  "sourcePath": "mobileNo"
}$j$::jsonb,
   false, 0, '1.0', true, false, 'system', 'system', now(), now()),
  ('e87a084a-874e-5e92-96ac-ee12a2878c33', NULL, 'bf55a922-22dc-5b90-af92-1065751d059a', '2a51ba57-0a91-4b08-a4b1-6baeac70605f', 'CustEmailId', '17af23e2-7c41-4cec-8457-5a4c3b991dbb', NULL, false,
   $j\${
  "sourceType": "USER_INPUT",
  "sourcePath": "Email"
}$j$::jsonb,
   false, 0, '1.0', true, false, 'system', 'system', now(), now()),
  ('68203fc6-7de2-5c70-90ac-3f47c01cb9d7', NULL, 'bf55a922-22dc-5b90-af92-1065751d059a', '2a51ba57-0a91-4b08-a4b1-6baeac70605f', 'ClientCallBackURL', '17af23e2-7c41-4cec-8457-5a4c3b991dbb', NULL, false,
   $j\${
  "sourceType": "STATIC_VALUE",
  "value": "__FRONTEND_KYC_URL__"
}$j$::jsonb,
   false, 0, '1.0', true, false, 'system', 'system', now(), now()),
  ('08befef6-8655-50f6-b942-47d968b86c94', NULL, 'bf55a922-22dc-5b90-af92-1065751d059a', '2a51ba57-0a91-4b08-a4b1-6baeac70605f', 'IsConsentFlag', '17af23e2-7c41-4cec-8457-5a4c3b991dbb', NULL, false,
   $j\${
  "sourceType": "STATIC_VALUE",
  "value": true
}$j$::jsonb,
   false, 0, '1.0', true, false, 'system', 'system', now(), now()),
  ('3d586cf0-b534-51fb-965f-baff0e287209', NULL, 'bf55a922-22dc-5b90-af92-1065751d059a', '2a51ba57-0a91-4b08-a4b1-6baeac70605f', 'GetRecordType', '17af23e2-7c41-4cec-8457-5a4c3b991dbb', NULL, false,
   $j\${
  "sourceType": "CONDITIONAL_LOGIC",
  "conditions": [
    {
      "when": "EQUALS",
      "field": "customerType",
      "equals": "Corporate",
      "then": {
        "sourceType": "STATIC_VALUE",
        "value": "LE"
      }
    },
    {
      "when": "DEFAULT",
      "then": {
        "sourceType": "STATIC_VALUE",
        "value": "IND"
      }
    }
  ]
}$j$::jsonb,
   false, 0, '1.0', true, false, 'system', 'system', now(), now()),
  ('b1c4f435-e269-5893-ae18-60f0f277bce8', NULL, 'bf55a922-22dc-5b90-af92-1065751d059a', '2a51ba57-0a91-4b08-a4b1-6baeac70605f', 'InputIdNo', '17af23e2-7c41-4cec-8457-5a4c3b991dbb', NULL, false,
   $j\${
  "sourceType": "CONDITIONAL_LOGIC",
  "conditions": [
    {
      "when": "EQUALS",
      "field": "documentType",
      "equals": "aadhaar",
      "then": {
        "sourceType": "USER_INPUT",
        "sourcePath": "aadharNo",
        "transformFn": {
          "type": "regex_replace",
          "pattern": "^\\\\d{8}",
          "replacement": ""
        }
      }
    },
    {
      "when": "EQUALS",
      "field": "documentType",
      "equals": "voterid",
      "then": {
        "sourceType": "USER_INPUT",
        "sourcePath": "voterID"
      }
    },
    {
      "when": "EQUALS",
      "field": "documentType",
      "equals": "dl",
      "then": {
        "sourceType": "USER_INPUT",
        "sourcePath": "DLNo"
      }
    },
    {
      "when": "EQUALS",
      "field": "documentType",
      "equals": "passport",
      "then": {
        "sourceType": "USER_INPUT",
        "sourcePath": "passportNo"
      }
    },
    {
      "when": "DEFAULT",
      "then": {
        "sourceType": "USER_INPUT",
        "sourcePath": "panNo"
      }
    }
  ]
}$j$::jsonb,
   false, 0, '1.0', true, false, 'system', 'system', now(), now()),
  ('5a939f33-690e-54d9-a21d-00547e95ca86', NULL, 'bf55a922-22dc-5b90-af92-1065751d059a', '2a51ba57-0a91-4b08-a4b1-6baeac70605f', 'InputIdType', '17af23e2-7c41-4cec-8457-5a4c3b991dbb', NULL, false,
   $j\${
  "sourceType": "USER_INPUT",
  "sourcePath": "documentType",
  "transformFn": {
    "type": "map",
    "map": {
      "pan": "C",
      "aadhaar": "E",
      "voterid": "B",
      "dl": "D",
      "passport": "A",
      "ckyc": "Z"
    },
    "default": "C"
  }
}$j$::jsonb,
   false, 0, '1.0', true, false, 'system', 'system', now(), now()),
  ('4bcd865b-ef2b-5065-ac6c-501e7b57a7ee', NULL, 'bf55a922-22dc-5b90-af92-1065751d059a', '2a51ba57-0a91-4b08-a4b1-6baeac70605f', 'DateOfBirth', '17af23e2-7c41-4cec-8457-5a4c3b991dbb', NULL, false,
   $j\${
  "sourceType": "CONDITIONAL_LOGIC",
  "conditions": [
    {
      "when": "EQUALS",
      "field": "customerType",
      "equals": "Corporate",
      "then": {
        "sourceType": "USER_INPUT",
        "sourcePath": "doj",
        "transformFn": {
          "type": "date_format",
          "format": "DD-MM-YYYY"
        }
      }
    },
    {
      "when": "DEFAULT",
      "then": {
        "sourceType": "USER_INPUT",
        "sourcePath": "dob",
        "transformFn": {
          "type": "date_format",
          "format": "DD-MM-YYYY"
        }
      }
    }
  ]
}$j$::jsonb,
   false, 0, '1.0', true, false, 'system', 'system', now(), now()),
  ('31b18466-e706-5531-9139-b76a24d73328', NULL, 'bf55a922-22dc-5b90-af92-1065751d059a', '2a51ba57-0a91-4b08-a4b1-6baeac70605f', 'SourceApplication', '17af23e2-7c41-4cec-8457-5a4c3b991dbb', NULL, false,
   $j\${
  "sourceType": "STATIC_VALUE",
  "value": "BPOS"
}$j$::jsonb,
   false, 0, '1.0', true, false, 'system', 'system', now(), now()),
  ('bded140d-14df-5df6-beb3-b738498769ea', NULL, 'bf55a922-22dc-5b90-af92-1065751d059a', '2a51ba57-0a91-4b08-a4b1-6baeac70605f', 'ApplicationRefNumber', '17af23e2-7c41-4cec-8457-5a4c3b991dbb', NULL, false,
   $j\${
  "sourceType": "CONDITIONAL_LOGIC",
  "conditions": [
    {
      "when": "NOT_EMPTY",
      "field": "entityId",
      "then": {
        "sourceType": "USER_INPUT",
        "sourcePath": "entityId"
      }
    },
    {
      "when": "DEFAULT",
      "then": {
        "sourceType": "INTERNAL_GENERATION",
        "generationType": "UUID_V4"
      }
    }
  ]
}$j$::jsonb,
   false, 0, '1.0', true, false, 'system', 'system', now(), now())
ON CONFLICT (id) DO UPDATE SET external_field_path = EXCLUDED.external_field_path, mapping_config = EXCLUDED.mapping_config,
  data_direction_id = EXCLUDED.data_direction_id, api_category_id = EXCLUDED.api_category_id, is_active = true, is_deleted = false, updated_at = now();
`,
  },
  {
    db: 'api',
    name: '07 KOTAK_CKYC_SEARCH response mappings (7)',
    sql: `
INSERT INTO field_mappings
  (id, field_id, i_registry_id, api_category_id, external_field_path, data_direction_id,
   transform_fn_id, is_external_only_field, mapping_config,
   is_array_mapping, array_depth, version, is_active, is_deleted,
   created_by, updated_by, created_at, updated_at)
VALUES
  ('7f0f0f67-f23c-5d99-8193-1719e25a70ec', NULL, 'bf55a922-22dc-5b90-af92-1065751d059a', '2a51ba57-0a91-4b08-a4b1-6baeac70605f', 'tokenId', 'f964791f-e795-41f2-8ca9-2635bd2b1c80', NULL, false,
   $j\${
  "sourceType": "USER_INPUT",
  "sourcePath": "TokenId"
}$j$::jsonb,
   false, 0, '1.0', true, false, 'system', 'system', now(), now()),
  ('3df467ed-cf65-58b8-90cb-780c9a6cd879', NULL, 'bf55a922-22dc-5b90-af92-1065751d059a', '2a51ba57-0a91-4b08-a4b1-6baeac70605f', 'partnerRequestId', 'f964791f-e795-41f2-8ca9-2635bd2b1c80', NULL, false,
   $j\${
  "sourceType": "USER_INPUT",
  "sourcePath": "vPartnerRequestID"
}$j$::jsonb,
   false, 0, '1.0', true, false, 'system', 'system', now(), now()),
  ('c66611c3-2e2a-5a37-b83a-696649c2aef7', NULL, 'bf55a922-22dc-5b90-af92-1065751d059a', '2a51ba57-0a91-4b08-a4b1-6baeac70605f', 'ErrorMessage', 'f964791f-e795-41f2-8ca9-2635bd2b1c80', NULL, false,
   $j\${
  "sourceType": "USER_INPUT",
  "sourcePath": "vStatusMessage"
}$j$::jsonb,
   false, 0, '1.0', true, false, 'system', 'system', now(), now()),
  ('19e3cf5f-574c-5624-a026-ea70cca34e6b', NULL, 'bf55a922-22dc-5b90-af92-1065751d059a', '2a51ba57-0a91-4b08-a4b1-6baeac70605f', 'KYC_Redirection_URL', 'f964791f-e795-41f2-8ca9-2635bd2b1c80', NULL, false,
   $j\${
  "sourceType": "USER_INPUT",
  "sourcePath": "vKYCURL"
}$j$::jsonb,
   false, 0, '1.0', true, false, 'system', 'system', now(), now()),
  ('8171dbda-ac6f-5cc6-8968-d5bc6b6b8b71', NULL, 'bf55a922-22dc-5b90-af92-1065751d059a', '2a51ba57-0a91-4b08-a4b1-6baeac70605f', 'proccessStatus', 'f964791f-e795-41f2-8ca9-2635bd2b1c80', NULL, false,
   $j\${
  "sourceType": "CONDITIONAL_LOGIC",
  "conditions": [
    {
      "when": "EQUALS",
      "field": "vStatus",
      "equals": "Success",
      "then": "OTP_SENT"
    },
    {
      "when": "DEFAULT",
      "then": "FAILED"
    }
  ]
}$j$::jsonb,
   false, 0, '1.0', true, false, 'system', 'system', now(), now()),
  ('31639bc9-f310-5aa0-b4ec-03d21033b6d8', NULL, 'bf55a922-22dc-5b90-af92-1065751d059a', '2a51ba57-0a91-4b08-a4b1-6baeac70605f', 'otpRequired', 'f964791f-e795-41f2-8ca9-2635bd2b1c80', NULL, false,
   $j\${
  "sourceType": "CONDITIONAL_LOGIC",
  "conditions": [
    {
      "when": "NOT_EMPTY",
      "field": "vKYCURL",
      "then": false
    },
    {
      "when": "EQUALS",
      "field": "vStatus",
      "equals": "Success",
      "then": true
    },
    {
      "when": "DEFAULT",
      "then": false
    }
  ]
}$j$::jsonb,
   false, 0, '1.0', true, false, 'system', 'system', now(), now()),
  ('93a63b63-d9f7-58dc-ab43-a3b37de0c42b', NULL, 'bf55a922-22dc-5b90-af92-1065751d059a', '2a51ba57-0a91-4b08-a4b1-6baeac70605f', 'OTPDigit', 'f964791f-e795-41f2-8ca9-2635bd2b1c80', NULL, false,
   $j\${
  "sourceType": "STATIC_VALUE",
  "value": 6
}$j$::jsonb,
   false, 0, '1.0', true, false, 'system', 'system', now(), now())
ON CONFLICT (id) DO UPDATE SET external_field_path = EXCLUDED.external_field_path, mapping_config = EXCLUDED.mapping_config,
  data_direction_id = EXCLUDED.data_direction_id, api_category_id = EXCLUDED.api_category_id, is_active = true, is_deleted = false, updated_at = now();
`,
  },
  {
    db: 'api',
    name: '08 KOTAK_CKYC_VERIFY request mappings (5)',
    sql: `
INSERT INTO field_mappings
  (id, field_id, i_registry_id, api_category_id, external_field_path, data_direction_id,
   transform_fn_id, is_external_only_field, mapping_config,
   is_array_mapping, array_depth, version, is_active, is_deleted,
   created_by, updated_by, created_at, updated_at)
VALUES
  ('b6440b2e-4e49-5dd6-a83a-4bdf928aaa42', NULL, 'bf55a922-22dc-5b90-af92-1065751d059a', '4ee5df2d-3db9-4402-83e3-22ed74292e6e', 'PartnerRequestId', '17af23e2-7c41-4cec-8457-5a4c3b991dbb', NULL, false,
   $j\${
  "sourceType": "USER_INPUT",
  "sourcePath": "partnerRequestId"
}$j$::jsonb,
   false, 0, '1.0', true, false, 'system', 'system', now(), now()),
  ('f6252187-b749-57e7-b789-9917e1d6fe61', NULL, 'bf55a922-22dc-5b90-af92-1065751d059a', '4ee5df2d-3db9-4402-83e3-22ed74292e6e', 'vCustomerMobileNumber', '17af23e2-7c41-4cec-8457-5a4c3b991dbb', NULL, false,
   $j\${
  "sourceType": "USER_INPUT",
  "sourcePath": "mobileNo"
}$j$::jsonb,
   false, 0, '1.0', true, false, 'system', 'system', now(), now()),
  ('919f20b6-f4d6-51cf-9819-10d74b2c8e99', NULL, 'bf55a922-22dc-5b90-af92-1065751d059a', '4ee5df2d-3db9-4402-83e3-22ed74292e6e', 'Isproprioter', '17af23e2-7c41-4cec-8457-5a4c3b991dbb', NULL, false,
   $j\${
  "sourceType": "STATIC_VALUE",
  "value": false
}$j$::jsonb,
   false, 0, '1.0', true, false, 'system', 'system', now(), now()),
  ('ccfe51ed-aee4-5143-b778-4de0ae4ece43', NULL, 'bf55a922-22dc-5b90-af92-1065751d059a', '4ee5df2d-3db9-4402-83e3-22ed74292e6e', 'IsConsent', '17af23e2-7c41-4cec-8457-5a4c3b991dbb', NULL, false,
   $j\${
  "sourceType": "STATIC_VALUE",
  "value": false
}$j$::jsonb,
   false, 0, '1.0', true, false, 'system', 'system', now(), now()),
  ('71169c89-2af4-5c57-982b-2108717de9b2', NULL, 'bf55a922-22dc-5b90-af92-1065751d059a', '4ee5df2d-3db9-4402-83e3-22ed74292e6e', 'OTPNumber', '17af23e2-7c41-4cec-8457-5a4c3b991dbb', NULL, false,
   $j\${
  "sourceType": "USER_INPUT",
  "sourcePath": "otp",
  "transformFn": {
    "type": "number"
  }
}$j$::jsonb,
   false, 0, '1.0', true, false, 'system', 'system', now(), now())
ON CONFLICT (id) DO UPDATE SET external_field_path = EXCLUDED.external_field_path, mapping_config = EXCLUDED.mapping_config,
  data_direction_id = EXCLUDED.data_direction_id, api_category_id = EXCLUDED.api_category_id, is_active = true, is_deleted = false, updated_at = now();
`,
  },
  {
    db: 'api',
    name: '09 KOTAK_CKYC_VERIFY response mappings (8)',
    sql: `
INSERT INTO field_mappings
  (id, field_id, i_registry_id, api_category_id, external_field_path, data_direction_id,
   transform_fn_id, is_external_only_field, mapping_config,
   is_array_mapping, array_depth, version, is_active, is_deleted,
   created_by, updated_by, created_at, updated_at)
VALUES
  ('9cc0702b-2ccd-586e-b89b-56af4a41c96c', NULL, 'bf55a922-22dc-5b90-af92-1065751d059a', '4ee5df2d-3db9-4402-83e3-22ed74292e6e', 'otpStatus', 'f964791f-e795-41f2-8ca9-2635bd2b1c80', NULL, false,
   $j\${
  "sourceType": "CONDITIONAL_LOGIC",
  "conditions": [
    {
      "when": "EQUALS",
      "field": "vStatus",
      "equals": "Success",
      "then": "VERIFIED"
    },
    {
      "when": "DEFAULT",
      "then": "FAILED"
    }
  ]
}$j$::jsonb,
   false, 0, '1.0', true, false, 'system', 'system', now(), now()),
  ('27668a7f-139c-5cec-a81a-6dbc6658e442', NULL, 'bf55a922-22dc-5b90-af92-1065751d059a', '4ee5df2d-3db9-4402-83e3-22ed74292e6e', 'tokenId', 'f964791f-e795-41f2-8ca9-2635bd2b1c80', NULL, false,
   $j\${
  "sourceType": "USER_INPUT",
  "sourcePath": "TokenId"
}$j$::jsonb,
   false, 0, '1.0', true, false, 'system', 'system', now(), now()),
  ('2e23a301-ec0d-5543-b7c8-f19868de77f9', NULL, 'bf55a922-22dc-5b90-af92-1065751d059a', '4ee5df2d-3db9-4402-83e3-22ed74292e6e', 'partnerRequestId', 'f964791f-e795-41f2-8ca9-2635bd2b1c80', NULL, false,
   $j\${
  "sourceType": "USER_INPUT",
  "sourcePath": "PartnerRequestId"
}$j$::jsonb,
   false, 0, '1.0', true, false, 'system', 'system', now(), now()),
  ('f4030114-8286-55c8-be7c-739e441ee0a5', NULL, 'bf55a922-22dc-5b90-af92-1065751d059a', '4ee5df2d-3db9-4402-83e3-22ed74292e6e', 'cKycNumber', 'f964791f-e795-41f2-8ca9-2635bd2b1c80', NULL, false,
   $j\${
  "sourceType": "USER_INPUT",
  "sourcePath": "vCKYCRefNumber"
}$j$::jsonb,
   false, 0, '1.0', true, false, 'system', 'system', now(), now()),
  ('fb7b79f5-ced8-5cbb-b501-794d620c6676', NULL, 'bf55a922-22dc-5b90-af92-1065751d059a', '4ee5df2d-3db9-4402-83e3-22ed74292e6e', 'maskedCkycNumber', 'f964791f-e795-41f2-8ca9-2635bd2b1c80', NULL, false,
   $j\${
  "sourceType": "USER_INPUT",
  "sourcePath": "vMaskedCKYCNumber"
}$j$::jsonb,
   false, 0, '1.0', true, false, 'system', 'system', now(), now()),
  ('6c7a3ffb-eb06-57e3-82d0-215fbd088def', NULL, 'bf55a922-22dc-5b90-af92-1065751d059a', '4ee5df2d-3db9-4402-83e3-22ed74292e6e', 'kycName', 'f964791f-e795-41f2-8ca9-2635bd2b1c80', NULL, false,
   $j\${
  "sourceType": "USER_INPUT",
  "sourcePath": "vKYCName"
}$j$::jsonb,
   false, 0, '1.0', true, false, 'system', 'system', now(), now()),
  ('c3bd1168-7fdc-5719-a6eb-6c5e5906afa9', NULL, 'bf55a922-22dc-5b90-af92-1065751d059a', '4ee5df2d-3db9-4402-83e3-22ed74292e6e', 'KYC_Redirection_URL', 'f964791f-e795-41f2-8ca9-2635bd2b1c80', NULL, false,
   $j\${
  "sourceType": "USER_INPUT",
  "sourcePath": "vKYCURL"
}$j$::jsonb,
   false, 0, '1.0', true, false, 'system', 'system', now(), now()),
  ('27a2c923-12af-5f84-864d-8e01c39d4608', NULL, 'bf55a922-22dc-5b90-af92-1065751d059a', '4ee5df2d-3db9-4402-83e3-22ed74292e6e', 'ErrorMessage', 'f964791f-e795-41f2-8ca9-2635bd2b1c80', NULL, false,
   $j\${
  "sourceType": "USER_INPUT",
  "sourcePath": "vStatusMessage"
}$j$::jsonb,
   false, 0, '1.0', true, false, 'system', 'system', now(), now())
ON CONFLICT (id) DO UPDATE SET external_field_path = EXCLUDED.external_field_path, mapping_config = EXCLUDED.mapping_config,
  data_direction_id = EXCLUDED.data_direction_id, api_category_id = EXCLUDED.api_category_id, is_active = true, is_deleted = false, updated_at = now();
`,
  },
  {
    db: 'api',
    name: '10 KOTAK_CKYC_STATUS request mappings (3)',
    sql: `
INSERT INTO field_mappings
  (id, field_id, i_registry_id, api_category_id, external_field_path, data_direction_id,
   transform_fn_id, is_external_only_field, mapping_config,
   is_array_mapping, array_depth, version, is_active, is_deleted,
   created_by, updated_by, created_at, updated_at)
VALUES
  ('044d8700-c867-5b62-887c-0e4c149e8c4d', NULL, 'bf55a922-22dc-5b90-af92-1065751d059a', 'f6d3f66d-a74b-437e-9cca-f31e38a757ca', 'TokenId', '17af23e2-7c41-4cec-8457-5a4c3b991dbb', NULL, false,
   $j\${
  "sourceType": "USER_INPUT",
  "sourcePath": "tokenId"
}$j$::jsonb,
   false, 0, '1.0', true, false, 'system', 'system', now(), now()),
  ('65758a93-a1c1-5ac4-b94d-04bcd72f211d', NULL, 'bf55a922-22dc-5b90-af92-1065751d059a', 'f6d3f66d-a74b-437e-9cca-f31e38a757ca', 'PartnerRequestId', '17af23e2-7c41-4cec-8457-5a4c3b991dbb', NULL, false,
   $j\${
  "sourceType": "USER_INPUT",
  "sourcePath": "partnerRequestId"
}$j$::jsonb,
   false, 0, '1.0', true, false, 'system', 'system', now(), now()),
  ('15b75d90-3c21-5328-90a1-b31ba2366d84', NULL, 'bf55a922-22dc-5b90-af92-1065751d059a', 'f6d3f66d-a74b-437e-9cca-f31e38a757ca', 'PartnerBPOSLoginId', '17af23e2-7c41-4cec-8457-5a4c3b991dbb', NULL, false,
   $j\${
  "sourceType": "STATIC_VALUE",
  "value": "__PARTNER_LOGIN_ID__"
}$j$::jsonb,
   false, 0, '1.0', true, false, 'system', 'system', now(), now())
ON CONFLICT (id) DO UPDATE SET external_field_path = EXCLUDED.external_field_path, mapping_config = EXCLUDED.mapping_config,
  data_direction_id = EXCLUDED.data_direction_id, api_category_id = EXCLUDED.api_category_id, is_active = true, is_deleted = false, updated_at = now();
`,
  },
  {
    db: 'api',
    name: '11 KOTAK_CKYC_STATUS response mappings (5)',
    sql: `
INSERT INTO field_mappings
  (id, field_id, i_registry_id, api_category_id, external_field_path, data_direction_id,
   transform_fn_id, is_external_only_field, mapping_config,
   is_array_mapping, array_depth, version, is_active, is_deleted,
   created_by, updated_by, created_at, updated_at)
VALUES
  ('83f1d934-74a0-5be7-9d1c-a81c1ce50a11', NULL, 'bf55a922-22dc-5b90-af92-1065751d059a', 'f6d3f66d-a74b-437e-9cca-f31e38a757ca', 'proccessStatus', 'f964791f-e795-41f2-8ca9-2635bd2b1c80', NULL, false,
   $j\${
  "sourceType": "CONDITIONAL_LOGIC",
  "conditions": [
    {
      "when": "EQUALS",
      "field": "CustomerJson.KYCStatus",
      "equals": "KYCSuccess",
      "then": "SUCCESS"
    },
    {
      "when": "DEFAULT",
      "then": "FAILED"
    }
  ]
}$j$::jsonb,
   false, 0, '1.0', true, false, 'system', 'system', now(), now()),
  ('8375a737-8bbc-5a12-af62-4d4312a3ae55', NULL, 'bf55a922-22dc-5b90-af92-1065751d059a', 'f6d3f66d-a74b-437e-9cca-f31e38a757ca', 'kycStatus', 'f964791f-e795-41f2-8ca9-2635bd2b1c80', NULL, false,
   $j\${
  "sourceType": "USER_INPUT",
  "sourcePath": "CustomerJson.KYCStatus"
}$j$::jsonb,
   false, 0, '1.0', true, false, 'system', 'system', now(), now()),
  ('4f602af7-c04d-5b73-b8ae-338efe806616', NULL, 'bf55a922-22dc-5b90-af92-1065751d059a', 'f6d3f66d-a74b-437e-9cca-f31e38a757ca', 'kycFullName', 'f964791f-e795-41f2-8ca9-2635bd2b1c80', NULL, false,
   $j\${
  "sourceType": "USER_INPUT",
  "sourcePath": "CustomerJson.KYCFullName"
}$j$::jsonb,
   false, 0, '1.0', true, false, 'system', 'system', now(), now()),
  ('2b591292-d4ec-5eb9-a5df-d8273696c605', NULL, 'bf55a922-22dc-5b90-af92-1065751d059a', 'f6d3f66d-a74b-437e-9cca-f31e38a757ca', 'verificationMethod', 'f964791f-e795-41f2-8ca9-2635bd2b1c80', NULL, false,
   $j\${
  "sourceType": "USER_INPUT",
  "sourcePath": "VerificationMethod"
}$j$::jsonb,
   false, 0, '1.0', true, false, 'system', 'system', now(), now()),
  ('129ff500-084e-556a-aed4-10571e69f3d2', NULL, 'bf55a922-22dc-5b90-af92-1065751d059a', 'f6d3f66d-a74b-437e-9cca-f31e38a757ca', 'ErrorMessage', 'f964791f-e795-41f2-8ca9-2635bd2b1c80', NULL, false,
   $j\${
  "sourceType": "CONDITIONAL_LOGIC",
  "conditions": [
    {
      "when": "EQUALS",
      "field": "ErrorMessage",
      "equals": "success",
      "then": ""
    },
    {
      "when": "DEFAULT",
      "then": {
        "sourceType": "USER_INPUT",
        "sourcePath": "ErrorMessage"
      }
    }
  ]
}$j$::jsonb,
   false, 0, '1.0', true, false, 'system', 'system', now(), now())
ON CONFLICT (id) DO UPDATE SET external_field_path = EXCLUDED.external_field_path, mapping_config = EXCLUDED.mapping_config,
  data_direction_id = EXCLUDED.data_direction_id, api_category_id = EXCLUDED.api_category_id, is_active = true, is_deleted = false, updated_at = now();
`,
  },
  {
    db: 'orch',
    name: '20 workflow steps (MTOR_KYC_WF + MTOR_VALIDATE_OTP_WF)',
    sql: `
INSERT INTO workflow_steps
  (id, workflow_dictionary_id, step_code, step_name, step_type_id, step_order, is_parallel, is_optional, config,
   is_active, is_deleted, created_by, updated_by, created_at, updated_at)
VALUES
  ('fa5b527c-3f7a-5b82-8998-b4592dd429ac', '5c9fadd1-5ab3-465e-85c5-6613b781e970', 'KOTAK_CKYC_SEARCH', 'Kotak CKYC Search', '9a1b2c44-4d11-4b0b-a111-3eab90102021', 10, false, false,
   $j\${}$j$::jsonb,
   true, false, 'system', 'system', now(), now()),
  ('3930f6e6-0452-507f-bbdf-ca5e2c13811e', '559a9908-6018-4dc2-ac7d-508d94a802b3', 'PREP_KOTAK_CKYC_CTX', 'Prepare Kotak CKYC Verify Context', 'ccacccb0-7bb8-4f2e-8c84-e88dc43955f2', 20, false, false,
   $j\${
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
}$j$::jsonb,
   true, false, 'system', 'system', now(), now()),
  ('610be86c-403e-5813-b4cd-866bbf89f533', '559a9908-6018-4dc2-ac7d-508d94a802b3', 'KOTAK_CKYC_VERIFY', 'Kotak CKYC Verify OTP', '9a1b2c44-4d11-4b0b-a111-3eab90102021', 21, false, false,
   $j\${}$j$::jsonb,
   true, false, 'system', 'system', now(), now()),
  ('4593f87f-116a-57ea-b5e3-5d63128d6d8f', '559a9908-6018-4dc2-ac7d-508d94a802b3', 'KOTAK_CKYC_STATUS', 'Kotak CKYC Status', '9a1b2c44-4d11-4b0b-a111-3eab90102021', 22, false, false,
   $j\${
  "condition": "KOTAK_CKYC_VERIFY && KOTAK_CKYC_VERIFY.otpStatus === 'VERIFIED'"
}$j$::jsonb,
   true, false, 'system', 'system', now(), now())
ON CONFLICT (id) DO UPDATE SET step_name = EXCLUDED.step_name, step_order = EXCLUDED.step_order, config = EXCLUDED.config, is_active = true, is_deleted = false, updated_at = now();
`,
  },
  {
    db: 'orch',
    name: '21 workflow bindings (step -> operation)',
    sql: `
INSERT INTO workflow_bindings
  (id, workflow_step_id, binding_type_id, binding_id, environment_id,
   is_active, is_deleted, created_by, updated_by, created_at, updated_at)
VALUES
  ('95f28ed8-e9d4-5d72-ae49-0710b0971f80', 'fa5b527c-3f7a-5b82-8998-b4592dd429ac', 'a1c9b001-1f55-4f12-9a21-5aef10204041', 'd651e9a7-c139-575a-a901-f007504bfbbb', '18bbb0bb-828f-4bed-9d3e-cf9d1fb4d8bd', true, false, 'system', 'system', now(), now()),
  ('f1098303-e220-5c6c-a8b3-733de35b6038', '610be86c-403e-5813-b4cd-866bbf89f533', 'a1c9b001-1f55-4f12-9a21-5aef10204041', 'baae0553-a5ff-5f55-8003-f5be7845c668', '18bbb0bb-828f-4bed-9d3e-cf9d1fb4d8bd', true, false, 'system', 'system', now(), now()),
  ('898685e8-0d55-5c83-b409-51853601cd0f', '4593f87f-116a-57ea-b5e3-5d63128d6d8f', 'a1c9b001-1f55-4f12-9a21-5aef10204041', '5dc0c71d-f066-51d1-b107-1f85dc5162c1', '18bbb0bb-828f-4bed-9d3e-cf9d1fb4d8bd', true, false, 'system', 'system', now(), now())
ON CONFLICT (id) DO UPDATE SET binding_id = EXCLUDED.binding_id, is_active = true, is_deleted = false, updated_at = now();
`,
  },
  {
    db: 'orch',
    name: '22 insurer_workflow_config (Kotak -> steps)',
    sql: `
INSERT INTO insurer_workflow_config
  (id, i_registry_id, workflow_id, workflow_step_id,
   is_active, is_deleted, created_by, updated_by, created_at, updated_at)
VALUES
  ('007f6788-8b47-5bb9-bdd7-995f94baf3a2', 'bf55a922-22dc-5b90-af92-1065751d059a', '5c9fadd1-5ab3-465e-85c5-6613b781e970', 'fa5b527c-3f7a-5b82-8998-b4592dd429ac', true, false, 'system', 'system', now(), now()),
  ('238950c4-1c4d-559e-b79c-da6bea453df7', 'bf55a922-22dc-5b90-af92-1065751d059a', '559a9908-6018-4dc2-ac7d-508d94a802b3', '3930f6e6-0452-507f-bbdf-ca5e2c13811e', true, false, 'system', 'system', now(), now()),
  ('53dea061-9737-5fcd-a6fb-447a8ff7518d', 'bf55a922-22dc-5b90-af92-1065751d059a', '559a9908-6018-4dc2-ac7d-508d94a802b3', '610be86c-403e-5813-b4cd-866bbf89f533', true, false, 'system', 'system', now(), now()),
  ('7a735a73-22fd-55e1-90e5-3b218ddcc8d3', 'bf55a922-22dc-5b90-af92-1065751d059a', '559a9908-6018-4dc2-ac7d-508d94a802b3', '4593f87f-116a-57ea-b5e3-5d63128d6d8f', true, false, 'system', 'system', now(), now())
ON CONFLICT (id) DO UPDATE SET workflow_step_id = EXCLUDED.workflow_step_id, is_active = true, is_deleted = false, updated_at = now();
`,
  },
  {
    db: 'orch',
    name: '23 workflow MTOR_KYC_STATUS_WF (Status call after the customer returns from the vKYC page)',
    sql: `
-- workflow row copied from MTOR_KYC_WF so every column is valid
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

-- same Status operation the OTP workflow uses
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
`,
  }
];

// ---------------------------------------------------------------------------

function render(sql) {
  let out = sql;
  for (const [k, v] of Object.entries(SECRETS)) out = out.split(k).join(v);
  return out;
}

const VERIFY = {
  api: [
    ["old manual CKYC rows left (expect all 0)",
     `SELECT (SELECT count(*) FROM api_registry WHERE code = 'KOTAK_CKYC') AS old_registry,
             (SELECT count(*) FROM api_engine_key_value_store WHERE code = 'KOTAK_CKYC_AES' AND id <> '2048eded-f133-5285-8240-3f3c62148b82') AS old_auth_types`],
    ["operations (expect 3: SEARCH / VERIFY / STATUS)",
     `SELECT o.operation_code, c.code AS category, a.code AS auth_type, o.is_active
      FROM api_operations o
      JOIN api_endpoints e ON e.id = o.api_endpoint_id
      JOIN api_engine_key_value_store a ON a.id = e.auth_type_id
      JOIN api_engine_key_value_store c ON c.id = o.api_category_id
      WHERE o.id IN ('d651e9a7-c139-575a-a901-f007504bfbbb', 'baae0553-a5ff-5f55-8003-f5be7845c668', '5dc0c71d-f066-51d1-b107-1f85dc5162c1') ORDER BY 1`],
    ["Kotak CKYC mappings by category / direction (expect SEARCH 23/7, VERIFY 5/8, STATUS 2/5; req dir 17af23e2.., res dir f964791f..)",
     `SELECT c.code AS category, m.data_direction_id, count(*) AS rows
      FROM field_mappings m JOIN api_engine_key_value_store c ON c.id = m.api_category_id
      WHERE m.i_registry_id = 'bf55a922-22dc-5b90-af92-1065751d059a' AND m.is_active AND NOT m.is_deleted
        AND m.api_category_id IN ('2a51ba57-0a91-4b08-a4b1-6baeac70605f','4ee5df2d-3db9-4402-83e3-22ed74292e6e','f6d3f66d-a74b-437e-9cca-f31e38a757ca')
      GROUP BY 1, 2 ORDER BY 1, 2`],
  ],
  orch: [
    ["workflow wiring (expect 5 rows: 1 search, 3 in the OTP workflow, 1 status-after-vKYC in MTOR_KYC_STATUS_WF)",
     `SELECT w.code AS workflow, s.step_code, s.step_order, (b.binding_id IS NOT NULL) AS has_binding, c.i_registry_id = 'bf55a922-22dc-5b90-af92-1065751d059a' AS tied_to_kotak
      FROM workflow_steps s
      JOIN workflow_dictionary w ON w.id = s.workflow_dictionary_id
      JOIN insurer_workflow_config c ON c.workflow_step_id = s.id
      LEFT JOIN workflow_bindings b ON b.workflow_step_id = s.id
      WHERE s.step_code LIKE '%KOTAK_CKYC%' ORDER BY w.code, s.step_order`],
  ],
};

async function main() {
  let Client;
  if (!DRY) {
    try { ({ Client } = require("pg")); }
    catch (_) { console.error("Missing dependency 'pg'. Run:  pnpm add -D -w pg"); process.exit(1); }
  }

  const steps = STEPS.filter((s) => !ONLY || s.db === ONLY);
  console.log(`Kotak CKYC seed: ${steps.length} steps${DRY ? " (dry run)" : ""}\n`);

  const clients = {};
  const skippedDbs = new Set();
  let failed = 0;

  async function clientFor(db) {
    if (clients[db]) return clients[db];
    if (skippedDbs.has(db)) return null;
    // strip Prisma-only query params (connection_limit, pool_timeout) that pg does not understand
    const url = DB_URLS[db].replace(/[?&](connection_limit|pool_timeout)=[^&]*/g, "").replace(/\?$/, "");
    const c = new Client({ connectionString: url });
    try {
      await c.connect();
    } catch (e) {
      if (OPTIONAL_DB.has(db)) { skippedDbs.add(db); return null; }
      throw new Error(`cannot connect to the ${db} database: ${e.message}`);
    }
    clients[db] = c;
    return c;
  }

  for (const step of steps) {
    const label = `[${step.db}] ${step.name}`;
    if (DRY) { console.log("  -", label); continue; }
    let c;
    try {
      c = await clientFor(step.db);
    } catch (e) {
      console.error(`  x ${label}\n      ${e.message}`);
      failed++;
      if (!KEEP_GOING) break;
      continue;
    }
    if (!c) { console.log(`  - ${label}  (skipped: optional database not reachable)`); continue; }
    try {
      await c.query("BEGIN");
      await c.query(render(step.sql));
      await c.query("COMMIT");
      console.log(`  ok ${label}`);
    } catch (e) {
      try { await c.query("ROLLBACK"); } catch (_) {}
      failed++;
      console.error(`  x ${label}\n      ${e.message}${e.detail ? "\n      " + e.detail : ""}`);
      if (/foreign key|does not exist/i.test(e.message)) {
        console.error("      (hint: this usually means your base master data / migrations are not loaded yet)");
      }
      if (!KEEP_GOING) break;
    }
  }

  if (!DRY && failed === 0) {
    console.log("\nVerification");
    for (const [db, queries] of Object.entries(VERIFY)) {
      const c = clients[db];
      if (!c) continue;
      for (const [title, q] of queries) {
        try {
          const r = await c.query(q);
          console.log(`  ${title}`);
          console.table(r.rows);
        } catch (e) { console.log(`  ${title}: ${e.message}`); }
      }
    }
  }

  for (const c of Object.values(clients)) await c.end().catch(() => {});
  if (!DRY) {
    console.log(failed ? `\nFinished with ${failed} failed step(s).` : "\nDone. Restart orchestration-svc and api-engine-svc so cached mappings reload.");
    if (skippedDbs.size) console.log(`Skipped (not reachable): ${[...skippedDbs].join(", ")}`);
  }
  process.exit(failed ? 1 : 0);
}

main().catch((e) => { console.error(e); process.exit(1); });