#!/usr/bin/env node
/**
 * kotak.payment.seed.js - one-file seed for the Zurich Kotak 4-wheeler PAYMENT (PayU, UAT)
 *
 *   MTOR_PYMT_WF : PREP_KOTAK_PAYMENT_CTX -> KOTAK_PAYU_INIT -> STORE_KOTAK_PYMT_RECORD   (Kotak-only steps)
 *
 *   PREP_KOTAK_PAYMENT_CTX   collects from the Kotak proposal: extQuoteId (-> PayU txnid), premium.totalPremium
 *                            (-> amount), and firstName / Email / mobileNo (proposal input).
 *   KOTAK_PAYU_INIT          PayU has no "create payment" API. The SHA-512 hash and the auto-submit <form> are built
 *                            by the response mapping formula "buildKotakPayuForm" (see PREREQUISITES). The HTTP call
 *                            of this step is only a harmless ping to PayU; no customer data is sent.
 *                            Output: paymentFormHtml, transactionId / Transaction_ID (= txnid), amount.
 *   STORE_KOTAK_PYMT_RECORD  writes the payment_transactions row (gateway EXTERNAL).
 *
 *   txnid  = extQuoteId returned by the Kotak proposal (letters/digits only, max 25 chars)
 *   amount = plan.payablePremium of the proposal response (premium.totalPremium), 2 decimals
 *   NOTE   PayU rejects a txnid it has seen before. To pay again, create a new proposal (new extQuoteId).
 *
 * The txnid comes from the Kotak PROPOSAL response row "extQuoteId", which is added by kotak.proposal.js (run that first).
 *
 * ALL PayU configuration is in the PAYU block right below (merchant key / salt, URLs). Edit there, run, done.
 * The key and salt are written into the response mapping config of KOTAK_PAYU_INIT (kept out of env vars on purpose).
 * Every step is an upsert (ids are md5 of a fixed name), so the script is safe to re-run.
 *
 * Prerequisites
 *   1. Kotak quote + CKYC + proposal seeds already loaded (insurer, MTOR_PYMT_WF, MTOR_PROPOSAL_WF).
 *   2. The formula "buildKotakPayuForm" pasted into
 *      apps/orchestration-svc/src/handlers/transform/utils/generation-type.resolver.ts
 *      (file kotak-payu-formula.snippet.ts: inside  case "COMPUTED_FIELD":  above  if (formula === 'buildCholaMotorPaymentMsg')).
 *      Until it is pasted this seed is inert. It only runs when a mapping says "formula": "buildKotakPayuForm".
 *   3. generic-webhook.controller.ts contains the Kotak/PayU branch (handleKotakPayuReturn): it checks PayU's response hash,
 *      calls PayU Verify Payment, updates the payment record and redirects to SUCCESS_URL / FAILURE_URL below
 *      (they come back from PayU in udf1 / udf2, signed by the hash).
 *   4. api-gateway .env:   KOTAK_PAYU_SALT=<same value as PAYU.SALT below>   (optional: KOTAK_PAYU_VERIFY_URL)
 *      The gateway has no DB access and needs the salt to verify PayU's hash.
 *   5. npm package `pg`:   pnpm add -D -w pg
 *
 * Usage
 *   node kotak.payment.seed.js                 run everything
 *   node kotak.payment.seed.js --dry-run       list the steps, touch nothing
 *   node kotak.payment.seed.js --only=api      run only one DB: api | orch
 *   node kotak.payment.seed.js --continue      keep going after a failed step
 *
 * After running: restart orchestration-svc and api-engine-svc so cached mappings / step config reload
 * (and the api-gateway after the controller / .env change).
 *
 * Test card (PayU test): 5123456789012346, CVV 123, any future expiry, OTP 123456.
 * Success ends on SUCCESS_URL?status=success&transactionId=<extQuoteId>.
 */
"use strict";

// ----------------------------- CONFIG --------------------------------------
const DB_URLS = {
  api: process.env.API_DB_URL || "postgresql://postgres:postgres@localhost:5432/api_engine",
  orch: process.env.ORCH_DB_URL || "postgresql://postgres:postgres@localhost:5432/orchestration-svc",
};
const OPTIONAL_DB = new Set([]);

// ----------------------------- PAYU CONFIG (edit here) ---------------------
const PAYU = {
  // ===================== CHANGE FOR EACH SERVER / ENVIRONMENT =====================
  // PayU posts the payment result (browser POST) to this URL: the api-gateway webhook of this server.
  CALLBACK_URL: "http://localhost:3001/api/v1/webhook/KOTAK/payment/callback",
  // Frontend pages the customer is sent to after paying (success / failure). Set here, NOT in the application env.
  // They travel inside the PayU form (udf1 / udf2) and come back in PayU's callback, so the webhook can redirect to them.
  SUCCESS_URL: "http://localhost:3002/en/insurelogist/payment-success",
  FAILURE_URL: "http://localhost:3002/en/insurelogist/payment-failed",
  // =================================================================================

  // PayU TEST merchant (106955). For production use the live key / salt and https://secure.payu.in/_payment
  KEY: "an7rIU",
  SALT: "8MUr8LS7",
  PAYMENT_URL: "https://test.payu.in/_payment",
  VERIFY_URL: "https://test.payu.in/merchant/postservice.php?form=2", // Verify Payment API (used by the webhook, NOT by the start step)
  PING_URL: "https://test.payu.in",        // the start step must make one HTTP call; this is a harmless ping (no verify here)
  TXN_PREFIX: "KTK",                       // only used when a proposal has no extQuoteId
  PRODUCT_INFO: "Kotak Motor Insurance",   // PayU productinfo (part of the hash)
};

// ----------------------------- FIXED IDS (same as the quote / CKYC / proposal seeds) --
const ID = {
  INSURER: "bf55a922-22dc-5b90-af92-1065751d059a", // Kotak insurer_registry
  PRODUCT_MOTOR: "683ce302-7eae-404c-ae21-21059d07a283",
  CATEGORY_PAYMENT: "18bce86c-8fe9-4413-ac40-3fb55d7a60a4", // CRT_PMT_TRANS
  CATEGORY_PROPOSAL: "9ba281ae-45e5-48b4-b93f-dd981461cf7d",
  DIR_REQUEST: "17af23e2-7c41-4cec-8457-5a4c3b991dbb",
  DIR_RESPONSE: "f964791f-e795-41f2-8ca9-2635bd2b1c80",
  API_STATUS_ACTIVE: "a46a7b1c-e5b9-49ca-9832-08da7c80574b",
  API_ENV: "1f61604e-26d2-41ad-806f-41361b4f4cc5",
  ORCH_ENV: "18bbb0bb-828f-4bed-9d3e-cf9d1fb4d8bd",
  PROTOCOL_REST: "8a63859b-d0d1-4ae9-a35a-8441cf5d3406",
  METHOD_POST: "e7c274fe-8eaf-4e16-a6cf-7f5353749b3f",
  PAYMENT_WF: "ed99cd5e-a0fd-4146-9a4a-7da7f03ece44", // MTOR_PYMT_WF
  STEP_TYPE_API: "9a1b2c44-4d11-4b0b-a111-3eab90102021",
  STEP_TYPE_PREP: "ccacccb0-7bb8-4f2e-8c84-e88dc43955f2",
  STEP_TYPE_STORE: "d3a0fbc1-7a22-44e2-8f33-0a9b7c301041", // STORE_DOMAIN_RECORD (payment_transactions)
  BINDING_TYPE_API: "a1c9b001-1f55-4f12-9a21-5aef10204041",
};

// placeholder -> value, applied to every SQL statement by render()
const SECRETS = {
  __PAYU_KEY__: PAYU.KEY,
  __PAYU_SALT__: PAYU.SALT,
  __PAYU_PAYMENT_URL__: PAYU.PAYMENT_URL,
  __PAYU_VERIFY_URL__: PAYU.VERIFY_URL,
  __PAYU_PING_URL__: PAYU.PING_URL,
  __PAYU_CALLBACK_URL__: PAYU.CALLBACK_URL,
  __PAYU_SUCCESS_URL__: PAYU.SUCCESS_URL,
  __PAYU_FAILURE_URL__: PAYU.FAILURE_URL,
  __PAYU_TXN_PREFIX__: PAYU.TXN_PREFIX,
  __PAYU_PRODUCT_INFO__: PAYU.PRODUCT_INFO,
};
// ---------------------------------------------------------------------------

const args = process.argv.slice(2);
const DRY = args.includes("--dry-run");
const KEEP_GOING = args.includes("--continue");
const ONLY = (args.find((a) => a.startsWith("--only=")) || "").split("=")[1];

// ----------------------------- MAPPING HELPERS -----------------------------
const J = (cfg) => "$j$" + JSON.stringify(cfg) + "$j$::jsonb"; // dollar-quoted jsonb literal

function mappingSql(prefix, category, direction, rows) {
  const values = rows
    .map(
      ([path, cfg]) =>
        `  (md5('${prefix}-${path}')::uuid::text, NULL, '${ID.INSURER}', '${category}', '${path}', '${direction}', NULL, false,\n` +
        `   ${J(cfg)},\n` +
        `   false, 0, '1.0', true, false, 'system', 'system', now(), now())`
    )
    .join(",\n");
  return `
INSERT INTO field_mappings
  (id, field_id, i_registry_id, api_category_id, external_field_path, data_direction_id,
   transform_fn_id, is_external_only_field, mapping_config,
   is_array_mapping, array_depth, version, is_active, is_deleted,
   created_by, updated_by, created_at, updated_at)
VALUES
${values}
ON CONFLICT (id) DO UPDATE SET external_field_path = EXCLUDED.external_field_path, mapping_config = EXCLUDED.mapping_config,
  data_direction_id = EXCLUDED.data_direction_id, api_category_id = EXCLUDED.api_category_id, is_active = true, is_deleted = false, updated_at = now();
`;
}

// PayU form formula (code lives in generation-type.resolver.ts). Field values are PATHS into the PREP output.
const payuFormula = (returnType) => ({
  sourceType: "COMPUTED_FIELD",
  formula: "buildKotakPayuForm",
  returnType, // html | txnid | amount | hash
  key: "__PAYU_KEY__",
  salt: "__PAYU_SALT__",
  paymentUrl: "__PAYU_PAYMENT_URL__",
  callbackUrl: "__PAYU_CALLBACK_URL__",
  successUrl: "__PAYU_SUCCESS_URL__",
  failureUrl: "__PAYU_FAILURE_URL__",
  txnPrefix: "__PAYU_TXN_PREFIX__",
  fields: {
    txnid: "txnid", // = Kotak proposal extQuoteId
    amount: "total_amount", // = premium.totalPremium
    firstname: "firstName",
    lastname: "lastName",
    email: "Email",
    phone: "mobileNo",
    productinfo: "__PAYU_PRODUCT_INFO__",
  },
});

// ----------------------------- MAPPINGS ------------------------------------
const PAYU_REQUEST_ROWS = [["key", { sourceType: "STATIC_VALUE", value: "__PAYU_KEY__" }]];
const PAYU_RESPONSE_ROWS = [
  ["paymentFormHtml", payuFormula("html")],
  ["transactionId", payuFormula("txnid")],
  ["Transaction_ID", payuFormula("txnid")],
  ["amount", payuFormula("amount")],
];

// ----------------------------- PREP STEP CONFIG ----------------------------
const PREP_CONFIG = {
  sources: [
    { stepCode: "KOTAK_PROPOSAL", mandatory: true, sourceType: "output", workflowCode: "MTOR_PROPOSAL_WF" },
    { stepCode: "KOTAK_PROPOSAL", mandatory: true, sourceType: "input", workflowCode: "MTOR_PROPOSAL_WF" },
  ],
  mappings: [
    { from: "premium.totalPremium", to: "total_amount" },
    { from: "premium.totalPremium", to: "premium" },
    { from: "extQuoteId", to: "txnid" },
    // customer details: the proposal INPUT may hold the form fields or the already-mapped Kotak request, so both are tried
    // (a path that is missing is skipped; the last one found wins)
    { from: "firstName", to: "firstName" },
    { from: "policyHolder.firstName", to: "firstName" },
    { from: "policyHolder.lastName", to: "lastName" },
    { from: "Email", to: "Email" },
    { from: "policyHolder.emailId", to: "Email" },
    { from: "mobileNo", to: "mobileNo" },
    { from: "policyHolder.phone.mobile", to: "mobileNo" },
  ],
  mandatory: true,
};

const STEPS = [
  {
    db: "api",
    name: "00 cleanup: rows of the earlier manual PayU SQL (old uuid5 ids only; the new md5 rows are never touched)",
    sql: `
DELETE FROM field_mappings
 WHERE i_registry_id = '${ID.INSURER}' AND api_category_id = '${ID.CATEGORY_PAYMENT}'
   AND id NOT IN (
     SELECT md5('kotak-payu-req-' || x)::uuid::text FROM unnest(ARRAY[${PAYU_REQUEST_ROWS.map((r) => "'" + r[0] + "'").join(",")}]) x
     UNION SELECT md5('kotak-payu-res-' || x)::uuid::text FROM unnest(ARRAY[${PAYU_RESPONSE_ROWS.map((r) => "'" + r[0] + "'").join(",")}]) x);
DELETE FROM api_operations
 WHERE operation_code = 'KOTAK_PAYU_INIT' AND id <> md5('api_operation:KOTAK_PAYU_INIT')::uuid::text;
DELETE FROM schemas
 WHERE name = 'KOTAK_PAYU_INIT_REQ' AND id <> md5('schema:KOTAK_PAYU_INIT_REQ')::uuid::text;
DELETE FROM api_endpoints
 WHERE api_registry_id IN (SELECT id FROM api_registry WHERE code = 'KOTAK_PAYU_INIT' AND i_registry_id = '${ID.INSURER}'
                            AND id <> md5('api_registry:KOTAK_PAYU_INIT')::uuid::text);
DELETE FROM api_registry
 WHERE code = 'KOTAK_PAYU_INIT' AND i_registry_id = '${ID.INSURER}' AND id <> md5('api_registry:KOTAK_PAYU_INIT')::uuid::text;
`,
  },
  {
    db: "orch",
    name: "00 cleanup: steps of the earlier manual PayU SQL (old uuid5 ids only)",
    sql: `
CREATE TEMP TABLE _old_payu_steps ON COMMIT DROP AS
  SELECT id FROM workflow_steps
   WHERE workflow_dictionary_id = '${ID.PAYMENT_WF}'
     AND step_code IN ('PREP_KOTAK_PAYMENT_CTX', 'KOTAK_PAYU_INIT', 'STORE_KOTAK_PYMT_RECORD')
     AND id NOT IN (md5('wf_step:PREP_KOTAK_PAYMENT_CTX')::uuid::text, md5('wf_step:KOTAK_PAYU_INIT')::uuid::text, md5('wf_step:STORE_KOTAK_PYMT_RECORD')::uuid::text);
DELETE FROM workflow_step_instances WHERE workflow_step_id IN (SELECT id FROM _old_payu_steps);
DELETE FROM insurer_workflow_config WHERE workflow_step_id IN (SELECT id FROM _old_payu_steps);
DELETE FROM workflow_bindings WHERE workflow_step_id IN (SELECT id FROM _old_payu_steps);
DELETE FROM workflow_steps WHERE id IN (SELECT id FROM _old_payu_steps);
`,
  },
  {
    db: "api",
    name: "02 api_registry (KOTAK_PAYU_INIT)",
    sql: `
INSERT INTO api_registry
  (id, i_registry_id, name, code, g_product_id, g_sub_product_id, variant_id, description, api_status_id,
   is_active, is_deleted, created_by, updated_by, created_at, updated_at)
VALUES
  (md5('api_registry:KOTAK_PAYU_INIT')::uuid::text, '${ID.INSURER}',
   'Kotak PayU Payment Init', 'KOTAK_PAYU_INIT', '${ID.PRODUCT_MOTOR}', NULL, NULL,
   'Kotak motor - PayU hosted checkout form (hash built in a response mapping)',
   '${ID.API_STATUS_ACTIVE}', true, false, 'system', 'system', now(), now())
ON CONFLICT (id) DO UPDATE SET name = EXCLUDED.name, code = EXCLUDED.code, description = EXCLUDED.description,
  is_active = true, is_deleted = false, updated_at = now();
`,
  },
  {
    db: "api",
    name: "03 api_endpoints (PayU ping endpoint, no auth)",
    sql: `
INSERT INTO api_endpoints
  (id, api_registry_id, environment_id, endpoint_url, protocol_id, auth_type_id, auth_config, timeout_ms,
   is_active, is_deleted, created_by, updated_by, created_at, updated_at)
VALUES
  (md5('api_endpoint:KOTAK_PAYU_INIT')::uuid::text, md5('api_registry:KOTAK_PAYU_INIT')::uuid::text,
   '${ID.API_ENV}', '__PAYU_PING_URL__', '${ID.PROTOCOL_REST}', NULL, NULL, 30000,
   true, false, 'system', 'system', now(), now())
ON CONFLICT (id) DO UPDATE SET endpoint_url = EXCLUDED.endpoint_url, is_active = true, is_deleted = false, updated_at = now();
`,
  },
  {
    db: "api",
    name: "04 request schema KOTAK_PAYU_INIT_REQ (only the merchant key)",
    sql: `
INSERT INTO schemas
  (id, name, g_product_id, g_sub_product_id, api_category_id, schema_type_id, version,
   json_schema, compatibility_mode_id, effective_from, effective_to,
   is_active, is_deleted, created_by, updated_by, created_at, updated_at)
VALUES
  (md5('schema:KOTAK_PAYU_INIT_REQ')::uuid::text, 'KOTAK_PAYU_INIT_REQ', '${ID.PRODUCT_MOTOR}', NULL,
   '${ID.CATEGORY_PAYMENT}', '${ID.DIR_REQUEST}', '1.0',
   ${J({ type: "object", title: "KOTAK_PAYU_INIT_REQUEST", properties: { key: { type: "string" } } })},
   NULL, now(), NULL, true, false, 'system', 'system', now(), now())
ON CONFLICT (id) DO UPDATE SET json_schema = EXCLUDED.json_schema, is_active = true, is_deleted = false, updated_at = now();
`,
  },
  {
    db: "api",
    name: "05 api_operation KOTAK_PAYU_INIT",
    sql: `
INSERT INTO api_operations
  (id, api_registry_id, api_endpoint_id, operation_code, api_category_id,
   protocol_id, http_method_id, path_template,
   request_schema_id, response_schema_id, headers_config, version,
   requires_encryption, is_active, is_deleted,
   created_by, updated_by, created_at, updated_at)
VALUES
  (md5('api_operation:KOTAK_PAYU_INIT')::uuid::text, md5('api_registry:KOTAK_PAYU_INIT')::uuid::text,
   md5('api_endpoint:KOTAK_PAYU_INIT')::uuid::text, 'KOTAK_PAYU_INIT', '${ID.CATEGORY_PAYMENT}',
   '${ID.PROTOCOL_REST}', '${ID.METHOD_POST}', NULL,
   md5('schema:KOTAK_PAYU_INIT_REQ')::uuid::text, NULL, '{"Content-Type": "application/json"}'::jsonb,
   '1.0', false, true, false, 'system', 'system', now(), now())
ON CONFLICT (id) DO UPDATE SET api_endpoint_id = EXCLUDED.api_endpoint_id, request_schema_id = EXCLUDED.request_schema_id,
  api_category_id = EXCLUDED.api_category_id, is_active = true, is_deleted = false, updated_at = now();
`,
  },
  {
    db: "api",
    name: "06 KOTAK_PAYU_INIT request mapping (1)",
    sql: mappingSql("kotak-payu-req", ID.CATEGORY_PAYMENT, ID.DIR_REQUEST, PAYU_REQUEST_ROWS),
  },
  {
    db: "api",
    name: "07 KOTAK_PAYU_INIT response mappings (4: form html, txnid x2, amount)",
    sql: mappingSql("kotak-payu-res", ID.CATEGORY_PAYMENT, ID.DIR_RESPONSE, PAYU_RESPONSE_ROWS),
  },
  {
    db: "orch",
    name: "20 workflow steps (MTOR_PYMT_WF: PREP 30, PayU form 31, store record 32)",
    sql: `
INSERT INTO workflow_steps
  (id, workflow_dictionary_id, step_code, step_name, step_type_id, step_order, is_parallel, is_optional, config,
   is_active, is_deleted, created_by, updated_by, created_at, updated_at)
VALUES
  (md5('wf_step:PREP_KOTAK_PAYMENT_CTX')::uuid::text, '${ID.PAYMENT_WF}',
   'PREP_KOTAK_PAYMENT_CTX', 'Prepare Kotak Payment Context', '${ID.STEP_TYPE_PREP}', 30, false, false,
   ${J(PREP_CONFIG)},
   true, false, 'system', 'system', now(), now()),
  (md5('wf_step:KOTAK_PAYU_INIT')::uuid::text, '${ID.PAYMENT_WF}',
   'KOTAK_PAYU_INIT', 'Kotak PayU Payment Form', '${ID.STEP_TYPE_API}', 31, false, false, '{}'::jsonb,
   true, false, 'system', 'system', now(), now()),
  (md5('wf_step:STORE_KOTAK_PYMT_RECORD')::uuid::text, '${ID.PAYMENT_WF}',
   'STORE_KOTAK_PYMT_RECORD', 'Store Kotak Payment Record', '${ID.STEP_TYPE_STORE}', 32, false, false,
   '{"defaultGateway": "EXTERNAL"}'::jsonb,
   true, false, 'system', 'system', now(), now())
ON CONFLICT (id) DO UPDATE SET step_name = EXCLUDED.step_name, step_order = EXCLUDED.step_order, config = EXCLUDED.config,
  is_active = true, is_deleted = false, updated_at = now();
`,
  },
  {
    db: "orch",
    name: "21 workflow binding (KOTAK_PAYU_INIT -> api_operation)",
    sql: `
INSERT INTO workflow_bindings
  (id, workflow_step_id, binding_type_id, binding_id, environment_id,
   is_active, is_deleted, created_by, updated_by, created_at, updated_at)
VALUES
  (md5('wf_binding:KOTAK_PAYU_INIT')::uuid::text, md5('wf_step:KOTAK_PAYU_INIT')::uuid::text,
   '${ID.BINDING_TYPE_API}', md5('api_operation:KOTAK_PAYU_INIT')::uuid::text,
   '${ID.ORCH_ENV}', true, false, 'system', 'system', now(), now())
ON CONFLICT (id) DO UPDATE SET binding_id = EXCLUDED.binding_id, is_active = true, is_deleted = false, updated_at = now();
`,
  },
  {
    db: "orch",
    name: "22 insurer_workflow_config (Kotak -> the 3 payment steps)",
    sql: `
INSERT INTO insurer_workflow_config
  (id, i_registry_id, workflow_id, workflow_step_id,
   is_active, is_deleted, created_by, updated_by, created_at, updated_at)
VALUES
  (md5('iwc:PREP_KOTAK_PAYMENT_CTX')::uuid::text, '${ID.INSURER}', '${ID.PAYMENT_WF}', md5('wf_step:PREP_KOTAK_PAYMENT_CTX')::uuid::text, true, false, 'system', 'system', now(), now()),
  (md5('iwc:KOTAK_PAYU_INIT')::uuid::text, '${ID.INSURER}', '${ID.PAYMENT_WF}', md5('wf_step:KOTAK_PAYU_INIT')::uuid::text, true, false, 'system', 'system', now(), now()),
  (md5('iwc:STORE_KOTAK_PYMT_RECORD')::uuid::text, '${ID.INSURER}', '${ID.PAYMENT_WF}', md5('wf_step:STORE_KOTAK_PYMT_RECORD')::uuid::text, true, false, 'system', 'system', now(), now())
ON CONFLICT (id) DO UPDATE SET workflow_step_id = EXCLUDED.workflow_step_id, is_active = true, is_deleted = false, updated_at = now();
`,
  },
];

// ---------------------------------------------------------------------------

function render(sql) {
  let out = sql;
  for (const [k, v] of Object.entries(SECRETS)) out = out.split(k).join(v);
  return out;
}

const VERIFY = {
  api: [
    ["proposal response has extQuoteId (expect 1 row)",
     `SELECT external_field_path, is_active FROM field_mappings
      WHERE id = md5('kotak-prop-res-extQuoteId')::uuid::text AND is_active AND NOT is_deleted`],
    ["operation (expect 1 row: KOTAK_PAYU_INIT)",
     `SELECT o.operation_code, e.endpoint_url, o.is_active
      FROM api_operations o JOIN api_endpoints e ON e.id = o.api_endpoint_id
      WHERE o.id = md5('api_operation:KOTAK_PAYU_INIT')::uuid::text`],
    ["PayU mappings (expect request 1, response 4)",
     `SELECT CASE m.data_direction_id WHEN '${ID.DIR_REQUEST}' THEN 'request' ELSE 'response' END AS direction, count(*) AS rows
      FROM field_mappings m
      WHERE m.i_registry_id = '${ID.INSURER}' AND m.api_category_id = '${ID.CATEGORY_PAYMENT}' AND m.is_active AND NOT m.is_deleted
        AND (m.id::text IN (SELECT md5('kotak-payu-req-' || x)::uuid::text FROM unnest(ARRAY[${PAYU_REQUEST_ROWS.map((r) => "'" + r[0] + "'").join(",")}]) x)
          OR m.id::text IN (SELECT md5('kotak-payu-res-' || x)::uuid::text FROM unnest(ARRAY[${PAYU_RESPONSE_ROWS.map((r) => "'" + r[0] + "'").join(",")}]) x))
      GROUP BY 1 ORDER BY 1`],
  ],
  orch: [
    ["payment wiring (expect 3 rows, orders 30 / 31 / 32, KOTAK_PAYU_INIT has a binding)",
     `SELECT s.step_order, s.step_code, (b.binding_id IS NOT NULL) AS has_binding
      FROM insurer_workflow_config c
      JOIN workflow_steps s ON s.id = c.workflow_step_id
      LEFT JOIN workflow_bindings b ON b.workflow_step_id = s.id
      WHERE c.i_registry_id = '${ID.INSURER}' AND c.workflow_id = '${ID.PAYMENT_WF}' AND c.is_active AND NOT c.is_deleted
        AND s.step_code LIKE '%KOTAK%'
      ORDER BY s.step_order`],
    ["safety: other insurers with NO config row for MTOR_PYMT_WF would run ALL its steps (expect 0 rows)",
     `SELECT ir.id AS insurer_registry_id
      FROM (SELECT DISTINCT i_registry_id AS id FROM insurer_workflow_config WHERE is_deleted = false) ir
      WHERE ir.id <> '${ID.INSURER}'
        AND NOT EXISTS (SELECT 1 FROM insurer_workflow_config c
                         WHERE c.i_registry_id = ir.id AND c.workflow_id = '${ID.PAYMENT_WF}' AND c.is_deleted = false)`],
  ],
};

async function main() {
  let Client;
  if (!DRY) {
    try { ({ Client } = require("pg")); }
    catch (_) { console.error("Missing dependency 'pg'. Run:  pnpm add -D -w pg"); process.exit(1); }
  }

  const steps = STEPS.filter((s) => !ONLY || s.db === ONLY);
  console.log(`Kotak PAYMENT seed: ${steps.length} steps${DRY ? " (dry run)" : ""}\n`);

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
      if (/foreign key|does not exist|null value/i.test(e.message)) {
        console.error("      (hint: the Kotak quote / CKYC / proposal seeds and the base workflow data must be loaded first)");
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
    console.log(failed ? `\nFinished with ${failed} failed step(s).` : "\nDone. Restart orchestration-svc and api-engine-svc so cached mappings / step config reload.");
    if (skippedDbs.size) console.log(`Skipped (not reachable): ${[...skippedDbs].join(", ")}`);
  }
  process.exit(failed ? 1 : 0);
}

if (require.main === module) {
  main().catch((e) => { console.error(e); process.exit(1); });
}

module.exports = { STEPS, render, PAYU_REQUEST_ROWS, PAYU_RESPONSE_ROWS };