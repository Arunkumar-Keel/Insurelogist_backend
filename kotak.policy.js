#!/usr/bin/env node
/**
 * kotak.policy.js - one-file seed for the Zurich Kotak 4-wheeler POLICY ISSUE + POLICY DOWNLOAD (UAT)
 *
 *   MTOR_POLICY_DOWNLOAD_WF (Kotak-only steps, run by the existing "Download policy" button):
 *     30 PREP_KOTAK_POLICY_CTX     offerId / quoteId / total_amount / Transaction_ID from the Kotak proposal output
 *     31 KOTAK_POLICY_ISSUE        POST .../four-wheeler/policy      -> policyNumber
 *     32 PREP_KOTAK_POLICY_DL_CTX  policyNumber from step 31
 *     33 KOTAK_POLICY_DOWNLOAD     POST .../api/document/download-pdf?generatePdf=true {policyNo} -> pdfData (base64)
 *                                  response row PolicyPdfBase64 = formula "extractBase64Document": the PDF is handed
 *                                  back to the page as base64 (nothing is uploaded) and the page downloads it
 *                                  (PaymentSuccess.tsx reads outputData.PolicyPdfBase64 for Kotak only)
 *
 * Token / headers: both endpoints copy auth_config from the Kotak QUOTE endpoint; the issue operation copies the
 * headers of the quote operation and then sets partnerCode / agentNumber to AGENT_NUMBER.
 * Both operations share one api category, so the shared request rows are wrapped in a condition: they are sent only
 * while no policyNumber exists (issue call); "policyNo" is sent only when policyNumber exists (download call).
 * Status / ErrorMessage treat the download response (it carries pdfData, no policyNumber) as a success.
 *
 * ALL configuration is in the CONFIG block below. Every step is an upsert (md5 ids) -> safe to re-run.
 *
 * Prerequisites
 *   1. Kotak quote + CKYC + proposal + payment seeds loaded.
 *   2. Backend: formula "extractBase64Document" in generation-type.resolver.ts
 *        node patch-resolver-kotak-base64.js "<path to generation-type.resolver.ts>"
 *      (no storage / upload settings are needed in .env for the base64 download)
 *   3. Frontend: PaymentSuccess.tsx with the Kotak base64 download.
 *   4. npm package `pg`:   pnpm add -D -w pg
 *
 * Usage
 *   node kotak.policy.js                 run everything
 *   node kotak.policy.js --dry-run       list the steps, touch nothing
 *   node kotak.policy.js --only=api      run only one DB: api | orch
 *   node kotak.policy.js --continue      keep going after a failed step
 *
 * After running: restart orchestration-svc and api-engine-svc so cached mappings / step config reload.
 * NOTE: the workflow issues the policy on every click (UAT). Do not double click.
 */
"use strict";

// ----------------------------- CONFIG --------------------------------------
const DB_URLS = {
  api: process.env.API_DB_URL || "postgresql://postgres:postgres@localhost:5432/api_engine",
  orch: process.env.ORCH_DB_URL || "postgresql://postgres:postgres@localhost:5432/orchestration-svc",
};

const KOTAK = {
  AGENT_NUMBER: "3224530000", // set as partnerCode / agentNumber header and in agents[0].agentNumber
  ISSUE_URL: "https://api.edge-nonprod.zurichkotak.com/zin/apdn/e/partner/uat/api/in/motor/four-wheeler/policy",
  DOWNLOAD_URL: "https://api.edge-nonprod.zurichkotak.com/zin/apdn/e/partner/uat/api/document/download-pdf?generatePdf=true",
};

const ID = {
  INSURER: "bf55a922-22dc-5b90-af92-1065751d059a", // Kotak insurer_registry
  PRODUCT_MOTOR: "683ce302-7eae-404c-ae21-21059d07a283",
  CAT: "f610044f-82b0-45c7-a444-2ff15c390660", // policy download api category
  REQ: "17af23e2-7c41-4cec-8457-5a4c3b991dbb",
  RES: "f964791f-e795-41f2-8ca9-2635bd2b1c80",
  WF: "59638b80-d35d-4a3e-beea-82981aacff0a", // MTOR_POLICY_DOWNLOAD_WF
  QUOTE_ENDPOINT: "7cceb9fd-411a-5fb7-856b-df2ad90fa10c", // token / auth_config source
  QUOTE_OPERATION: "38a41e48-a489-5a79-bfa5-e729570f4e1b", // headers source
  API_STATUS_ACTIVE: "a46a7b1c-e5b9-49ca-9832-08da7c80574b",
  STEP_TYPE_API: "9a1b2c44-4d11-4b0b-a111-3eab90102021",
  STEP_TYPE_PREP: "ccacccb0-7bb8-4f2e-8c84-e88dc43955f2",
  BINDING_TYPE_API: "a1c9b001-1f55-4f12-9a21-5aef10204041",
  ORCH_ENV: "18bbb0bb-828f-4bed-9d3e-cf9d1fb4d8bd",
};

const PLACEHOLDERS = {
  __AGENT__: KOTAK.AGENT_NUMBER,
  __ISSUE_URL__: KOTAK.ISSUE_URL,
  __DOWNLOAD_URL__: KOTAK.DOWNLOAD_URL,
};
// ---------------------------------------------------------------------------

const args = process.argv.slice(2);
const DRY = args.includes("--dry-run");
const KEEP_GOING = args.includes("--continue");
const ONLY = (args.find((a) => a.startsWith("--only=")) || "").split("=")[1];

const STEPS = [
  {
    db: "api",
    name: "1 registry",
    sql: `
INSERT INTO api_registry
  (id, i_registry_id, name, code, g_product_id, g_sub_product_id, variant_id, description, api_status_id,
   is_active, is_deleted, created_by, updated_by, created_at, updated_at)
VALUES
  (md5('api_registry:KOTAK_POLICY_ISSUE')::uuid::text, '${ID.INSURER}', 'Kotak Motor Policy Issue', 'KOTAK_POLICY_ISSUE',
   '${ID.PRODUCT_MOTOR}', NULL, NULL, 'Kotak four-wheeler policy issuance (after payment)',
   '${ID.API_STATUS_ACTIVE}', true, false, 'system', 'system', now(), now())
ON CONFLICT (id) DO UPDATE SET name = EXCLUDED.name, description = EXCLUDED.description, is_active = true, is_deleted = false, updated_at = now();
`,
  },
  {
    db: "api",
    name: "2 endpoint (OAuth2 auth_config copied from the Kotak quote endpoint)",
    sql: `
INSERT INTO api_endpoints
  (id, api_registry_id, environment_id, endpoint_url, protocol_id, auth_type_id, auth_config, timeout_ms,
   is_active, is_deleted, created_by, updated_by, created_at, updated_at)
SELECT md5('api_endpoint:KOTAK_POLICY_ISSUE')::uuid::text, md5('api_registry:KOTAK_POLICY_ISSUE')::uuid::text,
       e.environment_id, '__ISSUE_URL__',
       e.protocol_id, e.auth_type_id, e.auth_config, 30000, true, false, 'system', 'system', now(), now()
  FROM api_endpoints e WHERE e.id = '${ID.QUOTE_ENDPOINT}'
ON CONFLICT (id) DO UPDATE SET endpoint_url = EXCLUDED.endpoint_url, auth_type_id = EXCLUDED.auth_type_id,
  auth_config = EXCLUDED.auth_config, is_active = true, is_deleted = false, updated_at = now();
`,
  },
  {
    db: "api",
    name: "3 request schema",
    sql: `
INSERT INTO schemas
  (id, name, g_product_id, g_sub_product_id, api_category_id, schema_type_id, version,
   json_schema, compatibility_mode_id, effective_from, effective_to,
   is_active, is_deleted, created_by, updated_by, created_at, updated_at)
VALUES
  (md5('schema:KOTAK_POLICY_ISSUE_REQ')::uuid::text, 'KOTAK_POLICY_ISSUE_REQ', '${ID.PRODUCT_MOTOR}', NULL,
   '${ID.CAT}', '${ID.REQ}', '1.0',
   $json\${"type": "object", "title": "KOTAK_POLICY_ISSUE_REQUEST", "required": ["offerId", "quoteNumber", "agents", "plan", "payment"], "properties": {"offerId": {"type": "string"}, "quoteNumber": {"type": "string"}, "agents": {"type": "array", "items": {"type": "object", "properties": {"agentNumber": {"type": "string"}}}}, "plan": {"type": "object", "properties": {"payablePremium": {"type": "number"}}}, "payment": {"type": "object", "properties": {"paymentMethod": {"type": "number"}, "vPaymentModeCode": {"type": "string"}, "paymentAddInfo": {"type": "object", "properties": {"cdAccountNumber": {"type": "string"}}}, "transaction": {"type": "object", "properties": {"transactionId": {"type": "string"}, "transactionDate": {"type": "string"}}}}}}}$json$,
   NULL, now(), NULL, true, false, 'system', 'system', now(), now())
ON CONFLICT (id) DO UPDATE SET json_schema = EXCLUDED.json_schema, is_active = true, is_deleted = false, updated_at = now();
`,
  },
  {
    db: "api",
    name: "4 operation (headers copied from the Kotak quote operation, then the agent / partner number is set to AGENT_NUMBER)",
    sql: `
INSERT INTO api_operations
  (id, api_registry_id, api_endpoint_id, operation_code, api_category_id,
   protocol_id, http_method_id, path_template, request_schema_id, response_schema_id,
   headers_config, version, requires_encryption, is_active, is_deleted,
   created_by, updated_by, created_at, updated_at)
SELECT md5('api_operation:KOTAK_POLICY_ISSUE')::uuid::text, md5('api_registry:KOTAK_POLICY_ISSUE')::uuid::text,
       md5('api_endpoint:KOTAK_POLICY_ISSUE')::uuid::text, 'KOTAK_POLICY_ISSUE', '${ID.CAT}',
       o.protocol_id, o.http_method_id, NULL, md5('schema:KOTAK_POLICY_ISSUE_REQ')::uuid::text, NULL,
       jsonb_set(jsonb_set(o.headers_config, '{partnerCode}', '"__AGENT__"'), '{agentNumber}', '"__AGENT__"'),
       '1.0', false, true, false, 'system', 'system', now(), now()
  FROM api_operations o WHERE o.id = '${ID.QUOTE_OPERATION}'
ON CONFLICT (id) DO UPDATE SET api_endpoint_id = EXCLUDED.api_endpoint_id, request_schema_id = EXCLUDED.request_schema_id,
  headers_config = EXCLUDED.headers_config, api_category_id = EXCLUDED.api_category_id, is_active = true, is_deleted = false, updated_at = now();
`,
  },
  {
    db: "api",
    name: "4b DOWNLOAD: registry",
    sql: `
INSERT INTO api_registry
  (id, i_registry_id, name, code, g_product_id, g_sub_product_id, variant_id, description, api_status_id,
   is_active, is_deleted, created_by, updated_by, created_at, updated_at)
VALUES
  (md5('api_registry:KOTAK_POLICY_DOWNLOAD')::uuid::text, '${ID.INSURER}', 'Kotak Motor Policy Download', 'KOTAK_POLICY_DOWNLOAD',
   '${ID.PRODUCT_MOTOR}', NULL, NULL, 'Kotak policy document (base64 PDF, returned to the page and downloaded there)',
   '${ID.API_STATUS_ACTIVE}', true, false, 'system', 'system', now(), now())
ON CONFLICT (id) DO UPDATE SET name = EXCLUDED.name, description = EXCLUDED.description, is_active = true, is_deleted = false, updated_at = now();
`,
  },
  {
    db: "api",
    name: "4c DOWNLOAD: endpoint (token setup copied from the Kotak quote endpoint)",
    sql: `
INSERT INTO api_endpoints
  (id, api_registry_id, environment_id, endpoint_url, protocol_id, auth_type_id, auth_config, timeout_ms,
   is_active, is_deleted, created_by, updated_by, created_at, updated_at)
SELECT md5('api_endpoint:KOTAK_POLICY_DOWNLOAD')::uuid::text, md5('api_registry:KOTAK_POLICY_DOWNLOAD')::uuid::text,
       e.environment_id, '__DOWNLOAD_URL__',
       e.protocol_id, e.auth_type_id, e.auth_config, 60000, true, false, 'system', 'system', now(), now()
  FROM api_endpoints e WHERE e.id = '${ID.QUOTE_ENDPOINT}'
ON CONFLICT (id) DO UPDATE SET endpoint_url = EXCLUDED.endpoint_url, auth_type_id = EXCLUDED.auth_type_id,
  auth_config = EXCLUDED.auth_config, timeout_ms = EXCLUDED.timeout_ms, is_active = true, is_deleted = false, updated_at = now();
`,
  },
  {
    db: "api",
    name: "4d DOWNLOAD: request schema",
    sql: `
INSERT INTO schemas
  (id, name, g_product_id, g_sub_product_id, api_category_id, schema_type_id, version,
   json_schema, compatibility_mode_id, effective_from, effective_to,
   is_active, is_deleted, created_by, updated_by, created_at, updated_at)
VALUES
  (md5('schema:KOTAK_POLICY_DOWNLOAD_REQ')::uuid::text, 'KOTAK_POLICY_DOWNLOAD_REQ', '${ID.PRODUCT_MOTOR}', NULL,
   '${ID.CAT}', '${ID.REQ}', '1.0',
   $json\${"type": "object", "title": "KOTAK_POLICY_DOWNLOAD_REQUEST", "required": ["policyNo"], "properties": {"policyNo": {"type": "string"}}}$json$,
   NULL, now(), NULL, true, false, 'system', 'system', now(), now())
ON CONFLICT (id) DO UPDATE SET json_schema = EXCLUDED.json_schema, is_active = true, is_deleted = false, updated_at = now();
`,
  },
  {
    db: "api",
    name: "4e DOWNLOAD: operation (only Content-Type; the token header comes from the endpoint auth_config)",
    sql: `
INSERT INTO api_operations
  (id, api_registry_id, api_endpoint_id, operation_code, api_category_id,
   protocol_id, http_method_id, path_template, request_schema_id, response_schema_id,
   headers_config, version, requires_encryption, is_active, is_deleted,
   created_by, updated_by, created_at, updated_at)
SELECT md5('api_operation:KOTAK_POLICY_DOWNLOAD')::uuid::text, md5('api_registry:KOTAK_POLICY_DOWNLOAD')::uuid::text,
       md5('api_endpoint:KOTAK_POLICY_DOWNLOAD')::uuid::text, 'KOTAK_POLICY_DOWNLOAD', '${ID.CAT}',
       o.protocol_id, o.http_method_id, NULL, md5('schema:KOTAK_POLICY_DOWNLOAD_REQ')::uuid::text, NULL,
       '{"Content-Type": "application/json"}'::jsonb,
       '1.0', false, true, false, 'system', 'system', now(), now()
  FROM api_operations o WHERE o.id = '${ID.QUOTE_OPERATION}'
ON CONFLICT (id) DO UPDATE SET api_endpoint_id = EXCLUDED.api_endpoint_id, request_schema_id = EXCLUDED.request_schema_id,
  headers_config = EXCLUDED.headers_config, api_category_id = EXCLUDED.api_category_id, is_active = true, is_deleted = false, updated_at = now();
`,
  },
  {
    db: "api",
    name: "4f the empty cdAccountNumber row of the first version is switched off (empty values are not sent)",
    sql: `
UPDATE field_mappings SET is_active = false, is_deleted = true, updated_at = now()
 WHERE id = md5('kotak-pol-req-payment.paymentAddInfo.cdAccountNumber')::uuid::text;
`,
  },
  {
    db: "api",
    name: "5 request mappings (9)",
    sql: `
INSERT INTO field_mappings
  (id, field_id, i_registry_id, api_category_id, external_field_path, data_direction_id,
   transform_fn_id, is_external_only_field, mapping_config,
   is_array_mapping, array_depth, version, is_active, is_deleted,
   created_by, updated_by, created_at, updated_at)
VALUES
  (md5('kotak-pol-req-offerId')::uuid::text, NULL, '${ID.INSURER}', '${ID.CAT}', 'offerId', '${ID.REQ}', NULL, false,
   $j\${"sourceType": "CONDITIONAL_LOGIC", "omitIfEmpty": true, "conditions": [{"when": "EXISTS", "field": "policyNumber", "then": ""}, {"when": "DEFAULT", "then": {"sourceType": "USER_INPUT", "sourcePath": "offerId"}}]}$j$::jsonb,
   false, 0, '1.0', true, false, 'system', 'system', now(), now()),
  (md5('kotak-pol-req-quoteNumber')::uuid::text, NULL, '${ID.INSURER}', '${ID.CAT}', 'quoteNumber', '${ID.REQ}', NULL, false,
   $j\${"sourceType": "CONDITIONAL_LOGIC", "omitIfEmpty": true, "conditions": [{"when": "EXISTS", "field": "policyNumber", "then": ""}, {"when": "DEFAULT", "then": {"sourceType": "URL_TEMPLATE", "template": "{v}", "params": {"v": "quoteId"}}}]}$j$::jsonb,
   false, 0, '1.0', true, false, 'system', 'system', now(), now()),
  (md5('kotak-pol-req-agents[0].agentNumber')::uuid::text, NULL, '${ID.INSURER}', '${ID.CAT}', 'agents[0].agentNumber', '${ID.REQ}', NULL, false,
   $j\${"sourceType": "CONDITIONAL_LOGIC", "omitIfEmpty": true, "conditions": [{"when": "EXISTS", "field": "policyNumber", "then": ""}, {"when": "DEFAULT", "then": "__AGENT__"}]}$j$::jsonb,
   false, 0, '1.0', true, false, 'system', 'system', now(), now()),
  (md5('kotak-pol-req-plan.payablePremium')::uuid::text, NULL, '${ID.INSURER}', '${ID.CAT}', 'plan.payablePremium', '${ID.REQ}', NULL, false,
   $j\${"sourceType": "CONDITIONAL_LOGIC", "omitIfEmpty": true, "conditions": [{"when": "EXISTS", "field": "policyNumber", "then": ""}, {"when": "DEFAULT", "then": {"sourceType": "USER_INPUT", "sourcePath": "total_amount", "transformFn": {"type": "currency_to_number", "decimals": 0}}}]}$j$::jsonb,
   false, 0, '1.0', true, false, 'system', 'system', now(), now()),
  (md5('kotak-pol-req-payment.paymentMethod')::uuid::text, NULL, '${ID.INSURER}', '${ID.CAT}', 'payment.paymentMethod', '${ID.REQ}', NULL, false,
   $j\${"sourceType": "CONDITIONAL_LOGIC", "omitIfEmpty": true, "conditions": [{"when": "EXISTS", "field": "policyNumber", "then": ""}, {"when": "DEFAULT", "then": 31}]}$j$::jsonb,
   false, 0, '1.0', true, false, 'system', 'system', now(), now()),
  (md5('kotak-pol-req-payment.vPaymentModeCode')::uuid::text, NULL, '${ID.INSURER}', '${ID.CAT}', 'payment.vPaymentModeCode', '${ID.REQ}', NULL, false,
   $j\${"sourceType": "CONDITIONAL_LOGIC", "omitIfEmpty": true, "conditions": [{"when": "EXISTS", "field": "policyNumber", "then": ""}, {"when": "DEFAULT", "then": "PA"}]}$j$::jsonb,
   false, 0, '1.0', true, false, 'system', 'system', now(), now()),
  (md5('kotak-pol-req-payment.transaction.transactionId')::uuid::text, NULL, '${ID.INSURER}', '${ID.CAT}', 'payment.transaction.transactionId', '${ID.REQ}', NULL, false,
   $j\${"sourceType": "CONDITIONAL_LOGIC", "omitIfEmpty": true, "conditions": [{"when": "EXISTS", "field": "policyNumber", "then": ""}, {"when": "DEFAULT", "then": {"sourceType": "URL_TEMPLATE", "template": "{v}", "params": {"v": "Transaction_ID"}}}]}$j$::jsonb,
   false, 0, '1.0', true, false, 'system', 'system', now(), now()),
  (md5('kotak-pol-req-payment.transaction.transactionDate')::uuid::text, NULL, '${ID.INSURER}', '${ID.CAT}', 'payment.transaction.transactionDate', '${ID.REQ}', NULL, false,
   $j\${"sourceType": "CONDITIONAL_LOGIC", "omitIfEmpty": true, "conditions": [{"when": "EXISTS", "field": "policyNumber", "then": ""}, {"when": "DEFAULT", "then": {"sourceType": "COMPUTED_FIELD", "formula": "todayDate", "format": "YYYY-MM-DD"}}]}$j$::jsonb,
   false, 0, '1.0', true, false, 'system', 'system', now(), now()),
  (md5('kotak-pol-req-policyNo')::uuid::text, NULL, '${ID.INSURER}', '${ID.CAT}', 'policyNo', '${ID.REQ}', NULL, false,
   $j\${"sourceType": "USER_INPUT", "sourcePath": "policyNumber", "omitIfEmpty": true}$j$::jsonb,
   false, 0, '1.0', true, false, 'system', 'system', now(), now())
ON CONFLICT (id) DO UPDATE SET external_field_path = EXCLUDED.external_field_path, mapping_config = EXCLUDED.mapping_config,
  data_direction_id = EXCLUDED.data_direction_id, api_category_id = EXCLUDED.api_category_id, is_active = true, is_deleted = false, updated_at = now();
`,
  },
  {
    db: "api",
    name: "6 response mappings (9) - the PDF is returned as base64 in PolicyPdfBase64",
    sql: `
INSERT INTO field_mappings
  (id, field_id, i_registry_id, api_category_id, external_field_path, data_direction_id,
   transform_fn_id, is_external_only_field, mapping_config,
   is_array_mapping, array_depth, version, is_active, is_deleted,
   created_by, updated_by, created_at, updated_at)
VALUES
  (md5('kotak-pol-res-policyNumber')::uuid::text, NULL, '${ID.INSURER}', '${ID.CAT}', 'policyNumber', '${ID.RES}', NULL, false,
   $j\${"sourceType": "USER_INPUT", "sourcePath": "policyNumber", "omitIfEmpty": true}$j$::jsonb,
   false, 0, '1.0', true, false, 'system', 'system', now(), now()),
  (md5('kotak-pol-res-policyNo')::uuid::text, NULL, '${ID.INSURER}', '${ID.CAT}', 'policyNo', '${ID.RES}', NULL, false,
   $j\${"sourceType": "USER_INPUT", "sourcePath": "policyNumber", "omitIfEmpty": true}$j$::jsonb,
   false, 0, '1.0', true, false, 'system', 'system', now(), now()),
  (md5('kotak-pol-res-policyDetails.policyStartDate')::uuid::text, NULL, '${ID.INSURER}', '${ID.CAT}', 'policyDetails.policyStartDate', '${ID.RES}', NULL, false,
   $j\${"sourceType": "USER_INPUT", "sourcePath": "effectiveDate", "omitIfEmpty": true}$j$::jsonb,
   false, 0, '1.0', true, false, 'system', 'system', now(), now()),
  (md5('kotak-pol-res-policyDetails.policyEndDate')::uuid::text, NULL, '${ID.INSURER}', '${ID.CAT}', 'policyDetails.policyEndDate', '${ID.RES}', NULL, false,
   $j\${"sourceType": "USER_INPUT", "sourcePath": "expiryDate", "omitIfEmpty": true}$j$::jsonb,
   false, 0, '1.0', true, false, 'system', 'system', now(), now()),
  (md5('kotak-pol-res-policyHolderName')::uuid::text, NULL, '${ID.INSURER}', '${ID.CAT}', 'policyHolderName', '${ID.RES}', NULL, false,
   $j\${"sourceType": "USER_INPUT", "sourcePath": "policyHolder.fullName", "omitIfEmpty": true, "transformFn": {"type": "regex_replace", "pattern": "\\\\s+", "replacement": " "}}$j$::jsonb,
   false, 0, '1.0', true, false, 'system', 'system', now(), now()),
  (md5('kotak-pol-res-premium.totalPremium')::uuid::text, NULL, '${ID.INSURER}', '${ID.CAT}', 'premium.totalPremium', '${ID.RES}', NULL, false,
   $j\${"sourceType": "USER_INPUT", "sourcePath": "plan.payablePremium", "omitIfEmpty": true}$j$::jsonb,
   false, 0, '1.0', true, false, 'system', 'system', now(), now()),
  (md5('kotak-pol-res-PolicyPdfBase64')::uuid::text, NULL, '${ID.INSURER}', '${ID.CAT}', 'PolicyPdfBase64', '${ID.RES}', NULL, false,
   $j\${"sourceType": "COMPUTED_FIELD", "formula": "extractBase64Document", "sourcePath": "pdfData", "omitIfEmpty": true}$j$::jsonb,
   false, 0, '1.0', true, false, 'system', 'system', now(), now()),
  (md5('kotak-pol-res-Status')::uuid::text, NULL, '${ID.INSURER}', '${ID.CAT}', 'Status', '${ID.RES}', NULL, false,
   $j\${"sourceType": "CONDITIONAL_LOGIC", "conditions": [{"when": "EXISTS", "field": "vErrorMessage", "then": "Fail"}, {"when": "EXISTS", "field": "error", "then": "Fail"}, {"when": "EXISTS", "field": "message", "then": "Fail"}, {"when": "EXISTS", "field": "policyNumber", "then": "Success"}, {"when": "EXISTS", "field": "pdfData", "then": "Success"}, {"when": "EQUALS", "field": "success", "equals": true, "then": "Success"}, {"when": "DEFAULT", "then": "Fail"}]}$j$::jsonb,
   false, 0, '1.0', true, false, 'system', 'system', now(), now()),
  (md5('kotak-pol-res-ErrorMessage')::uuid::text, NULL, '${ID.INSURER}', '${ID.CAT}', 'ErrorMessage', '${ID.RES}', NULL, false,
   $j\${"sourceType": "CONDITIONAL_LOGIC", "conditions": [{"when": "EXISTS", "field": "vErrorMessage", "then": {"sourceType": "USER_INPUT", "sourcePath": "vErrorMessage"}}, {"when": "EXISTS", "field": "error", "then": {"sourceType": "USER_INPUT", "sourcePath": "error"}}, {"when": "EXISTS", "field": "message", "then": {"sourceType": "USER_INPUT", "sourcePath": "message"}}, {"when": "NOT_EMPTY", "field": "errorMessage", "then": {"sourceType": "USER_INPUT", "sourcePath": "errorMessage"}}, {"when": "EXISTS", "field": "policyNumber", "then": ""}, {"when": "EXISTS", "field": "pdfData", "then": ""}, {"when": "EQUALS", "field": "success", "equals": true, "then": ""}, {"when": "DEFAULT", "then": "Kotak could not complete the request. Please try again."}]}$j$::jsonb,
   false, 0, '1.0', true, false, 'system', 'system', now(), now())
ON CONFLICT (id) DO UPDATE SET external_field_path = EXCLUDED.external_field_path, mapping_config = EXCLUDED.mapping_config,
  data_direction_id = EXCLUDED.data_direction_id, api_category_id = EXCLUDED.api_category_id, is_active = true, is_deleted = false, updated_at = now();
`,
  },
  {
    db: "api",
    name: "6b the old upload mapping PolicyUrl is switched off (a database that ran the earlier version keeps no stale row)",
    sql: `
UPDATE field_mappings SET is_active = false, is_deleted = true, updated_at = now()
 WHERE id = md5('kotak-pol-res-PolicyUrl')::uuid::text;
`,
  },
  {
    db: "orch",
    name: "20 workflow_steps (30 PREP, 31 ISSUE, 32 PREP-DL, 33 DOWNLOAD)",
    sql: `
INSERT INTO workflow_steps
  (id, workflow_dictionary_id, step_code, step_name, step_type_id, step_order, is_parallel, is_optional, config,
   is_active, is_deleted, created_by, updated_by, created_at, updated_at)
VALUES
  (md5('wf_step:PREP_KOTAK_POLICY_CTX')::uuid::text, '${ID.WF}', 'PREP_KOTAK_POLICY_CTX', 'Prepare Kotak Policy Context',
   '${ID.STEP_TYPE_PREP}', 30, false, false,
   $j\${"sources": [{"stepCode": "KOTAK_PROPOSAL", "mandatory": true, "sourceType": "output", "workflowCode": "MTOR_PROPOSAL_WF"}], "mappings": [{"from": "quoteNumber", "to": "offerId"}, {"from": "proposalId", "to": "quoteId"}, {"from": "premium.totalPremium", "to": "total_amount"}, {"from": "extQuoteId", "to": "Transaction_ID"}], "mandatory": true}$j$::jsonb, true, false, 'system', 'system', now(), now()),
  (md5('wf_step:KOTAK_POLICY_ISSUE')::uuid::text, '${ID.WF}', 'KOTAK_POLICY_ISSUE', 'Kotak Policy Issue',
   '${ID.STEP_TYPE_API}', 31, false, false,
   $j\${"instanceKeyPath": "policyNumber"}$j$::jsonb, true, false, 'system', 'system', now(), now()),
  (md5('wf_step:PREP_KOTAK_POLICY_DL_CTX')::uuid::text, '${ID.WF}', 'PREP_KOTAK_POLICY_DL_CTX', 'Prepare Kotak Policy Download Context',
   '${ID.STEP_TYPE_PREP}', 32, false, false,
   $j\${"sources": [{"stepCode": "KOTAK_POLICY_ISSUE", "mandatory": true, "sourceType": "output", "workflowCode": "MTOR_POLICY_DOWNLOAD_WF"}], "mappings": [{"from": "policyNumber", "to": "policyNumber"}], "mandatory": true}$j$::jsonb, true, false, 'system', 'system', now(), now()),
  (md5('wf_step:KOTAK_POLICY_DOWNLOAD')::uuid::text, '${ID.WF}', 'KOTAK_POLICY_DOWNLOAD', 'Kotak Policy Download',
   '${ID.STEP_TYPE_API}', 33, false, false, '{}'::jsonb, true, false, 'system', 'system', now(), now())
ON CONFLICT (id) DO UPDATE SET step_name = EXCLUDED.step_name, step_order = EXCLUDED.step_order, config = EXCLUDED.config,
  is_active = true, is_deleted = false, updated_at = now();
`,
  },
  {
    db: "orch",
    name: "21 workflow_bindings (ISSUE, DOWNLOAD)",
    sql: `
INSERT INTO workflow_bindings
  (id, workflow_step_id, binding_type_id, binding_id, environment_id,
   is_active, is_deleted, created_by, updated_by, created_at, updated_at)
VALUES
  (md5('wf_binding:KOTAK_POLICY_ISSUE')::uuid::text, md5('wf_step:KOTAK_POLICY_ISSUE')::uuid::text,
   '${ID.BINDING_TYPE_API}', md5('api_operation:KOTAK_POLICY_ISSUE')::uuid::text,
   '${ID.ORCH_ENV}', true, false, 'system', 'system', now(), now()),
  (md5('wf_binding:KOTAK_POLICY_DOWNLOAD')::uuid::text, md5('wf_step:KOTAK_POLICY_DOWNLOAD')::uuid::text,
   '${ID.BINDING_TYPE_API}', md5('api_operation:KOTAK_POLICY_DOWNLOAD')::uuid::text,
   '${ID.ORCH_ENV}', true, false, 'system', 'system', now(), now())
ON CONFLICT (id) DO UPDATE SET binding_id = EXCLUDED.binding_id, is_active = true, is_deleted = false, updated_at = now();
`,
  },
  {
    db: "orch",
    name: "22 insurer_workflow_config (Kotak -> 4 steps)",
    sql: `
INSERT INTO insurer_workflow_config
  (id, i_registry_id, workflow_id, workflow_step_id, is_active, is_deleted, created_by, updated_by, created_at, updated_at)
VALUES
  (md5('iwc:PREP_KOTAK_POLICY_CTX')::uuid::text, '${ID.INSURER}', '${ID.WF}', md5('wf_step:PREP_KOTAK_POLICY_CTX')::uuid::text, true, false, 'system', 'system', now(), now()),
  (md5('iwc:KOTAK_POLICY_ISSUE')::uuid::text, '${ID.INSURER}', '${ID.WF}', md5('wf_step:KOTAK_POLICY_ISSUE')::uuid::text, true, false, 'system', 'system', now(), now()),
  (md5('iwc:PREP_KOTAK_POLICY_DL_CTX')::uuid::text, '${ID.INSURER}', '${ID.WF}', md5('wf_step:PREP_KOTAK_POLICY_DL_CTX')::uuid::text, true, false, 'system', 'system', now(), now()),
  (md5('iwc:KOTAK_POLICY_DOWNLOAD')::uuid::text, '${ID.INSURER}', '${ID.WF}', md5('wf_step:KOTAK_POLICY_DOWNLOAD')::uuid::text, true, false, 'system', 'system', now(), now())
ON CONFLICT (id) DO UPDATE SET workflow_step_id = EXCLUDED.workflow_step_id, is_active = true, is_deleted = false, updated_at = now();
`,
  },
];

function render(sql) {
  let out = sql;
  for (const [k, v] of Object.entries(PLACEHOLDERS)) out = out.split(k).join(v);
  return out;
}

const VERIFY = {
  api: [
    ["operations (expect 2: ISSUE + DOWNLOAD, agent header = AGENT_NUMBER)",
     `SELECT o.operation_code, o.headers_config->>'agentNumber' AS agent_header, e.endpoint_url
      FROM api_operations o JOIN api_endpoints e ON e.id = o.api_endpoint_id
      WHERE o.id IN (md5('api_operation:KOTAK_POLICY_ISSUE')::uuid::text, md5('api_operation:KOTAK_POLICY_DOWNLOAD')::uuid::text)
      ORDER BY o.operation_code`],
    ["mappings (expect request 9, response 9)",
     `SELECT CASE m.data_direction_id WHEN '${ID.REQ}' THEN 'request' ELSE 'response' END AS direction, count(*) AS rows
      FROM field_mappings m
      WHERE m.i_registry_id = '${ID.INSURER}' AND m.api_category_id = '${ID.CAT}' AND m.is_active AND NOT m.is_deleted
        AND m.external_field_path IN
          ('offerId','quoteNumber','agents[0].agentNumber','plan.payablePremium','payment.paymentMethod','payment.vPaymentModeCode',
           'payment.transaction.transactionId','payment.transaction.transactionDate','policyNo','policyNumber','policyDetails.policyStartDate',
           'policyDetails.policyEndDate','policyHolderName','premium.totalPremium','PolicyPdfBase64','Status','ErrorMessage')
      GROUP BY 1 ORDER BY 1`],
    ["PDF mapping (expect PolicyPdfBase64 active with formula extractBase64Document; PolicyUrl inactive or absent)",
     `SELECT external_field_path, mapping_config->>'formula' AS formula, is_active
      FROM field_mappings
      WHERE id IN (md5('kotak-pol-res-PolicyPdfBase64')::uuid::text, md5('kotak-pol-res-PolicyUrl')::uuid::text)
      ORDER BY external_field_path`],
  ],
  orch: [
    ["policy wiring (expect 4 rows: 30, 31, 32, 33; ISSUE and DOWNLOAD have a binding)",
     `SELECT s.step_order, s.step_code, (b.binding_id IS NOT NULL) AS has_binding
      FROM insurer_workflow_config c
      JOIN workflow_steps s ON s.id = c.workflow_step_id
      LEFT JOIN workflow_bindings b ON b.workflow_step_id = s.id
      WHERE c.i_registry_id = '${ID.INSURER}' AND c.workflow_id = '${ID.WF}' AND c.is_active AND NOT c.is_deleted
        AND s.step_code LIKE '%KOTAK%'
      ORDER BY s.step_order`],
    ["safety: other insurers with NO config row for this workflow would run the Kotak steps (expect 0 rows)",
     `SELECT ir.id AS insurer_registry_id
      FROM (SELECT DISTINCT i_registry_id AS id FROM insurer_workflow_config WHERE is_deleted = false) ir
      WHERE ir.id <> '${ID.INSURER}'
        AND NOT EXISTS (SELECT 1 FROM insurer_workflow_config c
                         WHERE c.i_registry_id = ir.id AND c.workflow_id = '${ID.WF}' AND c.is_deleted = false)`],
  ],
};

async function main() {
  let Client;
  if (!DRY) {
    try { ({ Client } = require("pg")); }
    catch (_) { console.error("Missing dependency 'pg'. Run:  pnpm add -D -w pg"); process.exit(1); }
  }
  const steps = STEPS.filter((s) => !ONLY || s.db === ONLY);
  console.log(`Kotak POLICY seed: ${steps.length} steps${DRY ? " (dry run)" : ""}\n`);

  const clients = {};
  let failed = 0;
  async function clientFor(db) {
    if (clients[db]) return clients[db];
    const url = DB_URLS[db].replace(/[?&](connection_limit|pool_timeout)=[^&]*/g, "").replace(/\?$/, "");
    const c = new Client({ connectionString: url });
    try { await c.connect(); } catch (e) { throw new Error(`cannot connect to the ${db} database: ${e.message}`); }
    clients[db] = c;
    return c;
  }

  for (const step of steps) {
    const label = `[${step.db}] ${step.name}`;
    if (DRY) { console.log("  -", label); continue; }
    let c;
    try { c = await clientFor(step.db); }
    catch (e) { console.error(`  x ${label}\n      ${e.message}`); failed++; if (!KEEP_GOING) break; continue; }
    try {
      await c.query("BEGIN");
      await c.query(render(step.sql));
      await c.query("COMMIT");
      console.log(`  ok ${label}`);
    } catch (e) {
      try { await c.query("ROLLBACK"); } catch (_) {}
      failed++;
      console.error(`  x ${label}\n      ${e.message}${e.detail ? "\n      " + e.detail : ""}`);
      if (/foreign key|does not exist|null value/i.test(e.message)) {
        console.error("      (hint: the Kotak quote / proposal / payment seeds and the base workflow data must be loaded first)");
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
        try { const r = await c.query(q); console.log(`  ${title}`); console.table(r.rows); }
        catch (e) { console.log(`  ${title}: ${e.message}`); }
      }
    }
  }
  for (const c of Object.values(clients)) await c.end().catch(() => {});
  if (!DRY) console.log(failed ? `\nFinished with ${failed} failed step(s).` : "\nDone. Restart orchestration-svc and api-engine-svc so cached mappings / step config reload.");
  process.exit(failed ? 1 : 0);
}

if (require.main === module) main().catch((e) => { console.error(e); process.exit(1); });
module.exports = { STEPS, render };