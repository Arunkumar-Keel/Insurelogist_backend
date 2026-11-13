#!/usr/bin/env node
/**
 * kotak.proposal.seed.js - one-file seed for the Zurich Kotak 4-wheeler PROPOSAL (UAT)
 *
 *   MTOR_PROPOSAL_WF : PREP_KOTAK_PROPOSAL_CTX -> KOTAK_PROPOSAL -> UPDATE_PROPOSAL_RECORD (shared step)
 *
 *   PREP_KOTAK_PROPOSAL_CTX  collects registration no. (quote input), PAN / ID (CKYC input) and the CKYC
 *                            partnerRequestId (CKYC Search output, or the Status call input after vKYC).
 *   KOTAK_PROPOSAL           POST .../four-wheeler/quote  with offerId + policyHolder + product.
 *                            Same OAuth2 token as the quote (header X-Z-Auth-Token): the endpoint auth_config and the
 *                            operation headers are COPIED from the Kotak quote rows, so no secret is stored here.
 *
 * Response notes
 *   - Status = Success only when quoteId, offerId and extQuoteId are all returned. Otherwise Fail, and ErrorMessage is
 *     Kotak's own tag (vErrorMessage, e.g. "MULE:EXPRESSION", else error / message), with a generic text as the last fallback.
 *   - extQuoteId (Kotak's id) is used as the PayU txnid by the payment seed (kotak.payment.js).
 *
 * Request notes
 *   - offerId            = quoteId sent by the proposal page (= the offerId returned by the quote call)
 *   - names              = form name split: first word / middle words / last word (one word -> first = last)
 *   - kycReferenceNo     = CKYC Search vPartnerRequestID (carried by the PREP step)
 *   - identification     = PAN entry only when a PAN exists, GSTIN entry only when a GSTIN is entered
 *                          (needs the "omitIfEmpty" support in mapping.handler.ts - see PREREQUISITES)
 *   - regNumber          = DEFAULT_REG_NUMBER ("NEW") when the new car has no registration number yet
 *   - inspection         = { inspectionNumber: "" }
 *
 * Every step is an upsert (ids are md5 of a fixed name), so the script is safe to re-run.
 *
 * Prerequisites
 *   1. Kotak quote seed + CKYC seed already loaded (insurer, quote endpoint / operation, MTOR_PROPOSAL_WF, UPDATE_PROPOSAL_RECORD step).
 *   2. orchestration-svc contains the omitIfEmpty patch in
 *      apps/orchestration-svc/src/handlers/transform/mapping.handler.ts  (before setNestedValue):
 *          if (mappingConfig?.omitIfEmpty === true && (value === undefined || value === null || value === "")) { continue; }
 *   3. npm package `pg`:   pnpm add -D -w pg
 *
 * Usage
 *   node kotak.proposal.seed.js                 run everything
 *   node kotak.proposal.seed.js --dry-run       list the steps, touch nothing
 *   node kotak.proposal.seed.js --only=api      run only one DB: api | orch
 *   node kotak.proposal.seed.js --continue      keep going after a failed step
 *
 * After running: restart orchestration-svc and api-engine-svc so cached mappings / step config reload.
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
  // ===================== CHANGE FOR EACH SERVER / ENVIRONMENT =====================
  PROPOSAL_URL: "https://api.edge-nonprod.zurichkotak.com/zin/apdn/e/partner/uat/api/in/motor/four-wheeler/quote",
  AGENT_NUMBER: "3224530000",
  DEALER_CODE: "HONDA",
  DEFAULT_REG_NUMBER: "NEW", // sent when a new car has no registration number yet
  // =================================================================================
};

// ----------------------------- FIXED IDS (same as the quote / CKYC seeds) --
const ID = {
  INSURER: "bf55a922-22dc-5b90-af92-1065751d059a", // Kotak insurer_registry
  PRODUCT_MOTOR: "683ce302-7eae-404c-ae21-21059d07a283",
  CATEGORY_PROPOSAL: "9ba281ae-45e5-48b4-b93f-dd981461cf7d",
  DIR_REQUEST: "17af23e2-7c41-4cec-8457-5a4c3b991dbb",
  DIR_RESPONSE: "f964791f-e795-41f2-8ca9-2635bd2b1c80",
  API_STATUS_ACTIVE: "a46a7b1c-e5b9-49ca-9832-08da7c80574b",
  QUOTE_ENDPOINT: "7cceb9fd-411a-5fb7-856b-df2ad90fa10c", // auth_config copied from here
  QUOTE_OPERATION: "38a41e48-a489-5a79-bfa5-e729570f4e1b", // headers copied from here
  PROPOSAL_WF: "dcbf0041-e9a2-4d7b-92c0-a3bef527b95d", // MTOR_PROPOSAL_WF
  UPDATE_PROPOSAL_STEP: "e06988d2-ab8a-4b62-b54e-497981cef59e", // shared UPDATE_PROPOSAL_RECORD
  STEP_TYPE_API: "9a1b2c44-4d11-4b0b-a111-3eab90102021",
  STEP_TYPE_PREP: "ccacccb0-7bb8-4f2e-8c84-e88dc43955f2",
  BINDING_TYPE_API: "a1c9b001-1f55-4f12-9a21-5aef10204041",
  ORCH_ENV: "18bbb0bb-828f-4bed-9d3e-cf9d1fb4d8bd",
};

// placeholder -> value, applied to every SQL statement by render()
const SECRETS = {
  __PROPOSAL_URL__: KOTAK.PROPOSAL_URL,
};
// ---------------------------------------------------------------------------

const args = process.argv.slice(2);
const DRY = args.includes("--dry-run");
const KEEP_GOING = args.includes("--continue");
const ONLY = (args.find((a) => a.startsWith("--only=")) || "").split("=")[1];

// ----------------------------- MAPPING HELPERS -----------------------------
const J = (cfg) => "$j$" + JSON.stringify(cfg) + "$j$::jsonb"; // dollar-quoted jsonb literal

const USER = (sourcePath, extra = {}) => ({ sourceType: "USER_INPUT", sourcePath, ...extra });
const STATIC = (value) => ({ sourceType: "STATIC_VALUE", value });
const re = (pattern, replacement = "") => ({ type: "regex_replace", pattern, replacement });
const isCorporate = { when: "EQUALS", field: "customerType", equals: "Corporate" };

function mappingSql(prefix, direction, rows) {
  const values = rows
    .map(
      ([path, cfg]) =>
        `  (md5('${prefix}-${path}')::uuid::text, NULL, '${ID.INSURER}', '${ID.CATEGORY_PROPOSAL}', '${path}', '${direction}', NULL, false,\n` +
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

// ----------------------------- REQUEST MAPPINGS (34) -----------------------
const REQUEST_ROWS = [
  ["offerId", USER("quoteId")],
  ["agents[0].agentNumber", STATIC("__AGENT_NUMBER__")],
  ["agents[0].dealerCode", STATIC("__DEALER_CODE__")],
  ["agents[0].localAgentInfo.specifiedPersonId", STATIC("")],

  ["policyHolder.policyHolderType", { sourceType: "CONDITIONAL_LOGIC", conditions: [{ ...isCorporate, then: "BUSINESS" }, { when: "DEFAULT", then: "PERSON" }] }],
  ["policyHolder.title", USER("Title", { transformFn: re("\\.$") })], // "Mr." -> "Mr"
  [
    "policyHolder.firstName", // first word of the form name (Corporate = company name)
    {
      sourceType: "CONDITIONAL_LOGIC",
      conditions: [
        { ...isCorporate, then: USER("companyName") },
        { when: "DEFAULT", then: USER("firstName", { transformFn: re("^\\s+|\\s+.*$") }) },
      ],
    },
  ],
  [
    "policyHolder.middleName", // words between first and last ("" for 1 or 2 words)
    {
      sourceType: "CONDITIONAL_LOGIC",
      conditions: [
        { ...isCorporate, then: STATIC("") },
        { when: "DEFAULT", then: USER("firstName", { transformFn: re("^\\S+\\s+|\\s*\\S+$") }) },
      ],
    },
  ],
  [
    "policyHolder.lastName", // last word (a one-word name is sent as first and last)
    {
      sourceType: "CONDITIONAL_LOGIC",
      conditions: [
        { ...isCorporate, then: STATIC("") },
        { when: "DEFAULT", then: USER("firstName", { transformFn: re("^.*\\s") }) },
      ],
    },
  ],
  [
    "policyHolder.gender",
    { sourceType: "CONDITIONAL_LOGIC", conditions: [{ ...isCorporate, then: STATIC("") }, { when: "DEFAULT", then: USER("gender", { default: "" }) }] },
  ],
  [
    "policyHolder.dateOfBirth", // Individual dob / Corporate doj, YYYY-MM-DD
    {
      sourceType: "CONDITIONAL_LOGIC",
      conditions: [
        { ...isCorporate, then: USER("doj", { transformFn: { type: "date_format", format: "YYYY-MM-DD" } }) },
        { when: "DEFAULT", then: USER("dob", { transformFn: { type: "date_format", format: "YYYY-MM-DD" } }) },
      ],
    },
  ],
  ["policyHolder.emailId", USER("Email")],
  ["policyHolder.phone.mobile", USER("mobileNo")],
  ["policyHolder.address.addressLine1", USER("address")],
  ["policyHolder.address.postalCode", USER("pincode")],

  [
    "policyHolder.identification[0].idType", // PAN, left out when there is no PAN
    {
      sourceType: "CONDITIONAL_LOGIC",
      omitIfEmpty: true,
      conditions: [
        { when: "NOT_EMPTY", field: "panNo", then: "PAN" },
        { when: "EQUALS", field: "kycIdType", equals: "C", then: "PAN" },
        { when: "DEFAULT", then: "" },
      ],
    },
  ],
  [
    "policyHolder.identification[0].idNumber",
    {
      sourceType: "CONDITIONAL_LOGIC",
      omitIfEmpty: true,
      conditions: [
        { when: "NOT_EMPTY", field: "panNo", then: USER("panNo") },
        { when: "EQUALS", field: "kycIdType", equals: "C", then: USER("kycIdNo") },
        { when: "DEFAULT", then: "" },
      ],
    },
  ],
  [
    "policyHolder.identification[1].idType", // GSTIN, only when a GSTIN is entered (companies)
    { sourceType: "CONDITIONAL_LOGIC", omitIfEmpty: true, conditions: [{ when: "NOT_EMPTY", field: "GSTIN", then: "GSTIN" }, { when: "DEFAULT", then: "" }] },
  ],
  [
    "policyHolder.identification[1].idNumber",
    { sourceType: "CONDITIONAL_LOGIC", omitIfEmpty: true, conditions: [{ when: "NOT_EMPTY", field: "GSTIN", then: USER("GSTIN") }, { when: "DEFAULT", then: "" }] },
  ],
  ["policyHolder.localPersonInfo.isPoliticallyExposed", STATIC(false)],
  ["policyHolder.localPersonInfo.ckyc.kycReferenceNo", USER("kycReferenceNo", { default: "" })], // CKYC Search vPartnerRequestID

  ["product.engineNumber", USER("engineNo")],
  ["product.vinNumber", USER("chassisNo")],
  [
    "product.regNumber", // New Business has no vehicle number yet -> DEFAULT_REG_NUMBER ("NEW"); other business sends the vehicle number
    {
      sourceType: "CONDITIONAL_LOGIC",
      conditions: [
        { when: "NOT_EMPTY", field: "registrationNo", then: USER("registrationNo", { transformFn: re("[^A-Za-z0-9]") }) },
        { when: "DEFAULT", then: "__DEFAULT_REG_NUMBER__" },
      ],
      transformFn: { type: "to_upper" },
    },
  ],
  ["product.isFinanced", USER("isFinancierDetails", { default: false })],
  ["product.financeAgreementType", USER("financingType", { default: "" })],
  ["product.financeCompanyName", USER("financierName", { default: "" })],
  ["product.financeCompanyAddress", USER("financierAddress", { default: "" })],
  ["product.loanAccountNumber", STATIC("")],
  ["product.inspection.inspectionNumber", STATIC("")],

  ["product.nominee[0].firstName", USER("nomineeFirstName", { default: "", transformFn: re("\\s+\\S+$") })], // "Ram Kumar" -> "Ram"
  ["product.nominee[0].lastName", USER("nomineeFirstName", { default: "", transformFn: re("^.*\\s") })], // one word -> same word
  ["product.nominee[0].dateOfBirth", USER("nomineeDob", { default: "", transformFn: { type: "date_format", format: "YYYY-MM-DD" } })],
  ["product.nominee[0].relationship", USER("nomineeRelation", { default: "Others" })],
];

// ----------------------------- RESPONSE MAPPINGS (11) ----------------------
const RESPONSE_ROWS = [
  ["proposalId", USER("quoteId")],
  ["proposalNumber", USER("quoteId")],
  ["quoteNumber", USER("offerId")],
  ["extQuoteId", { ...USER("extQuoteId"), omitIfEmpty: true }], // Kotak's id (PayU txnid); only present on success
  ["policyDetails.policyStartDate", USER("effectiveDate")],
  ["policyDetails.policyEndDate", USER("expiryDate")],
  ["premium.totalPremium", USER("plan.payablePremium", { transformFn: { type: "currency_to_number", decimals: 0 } })],
  ["premium.netPremium", USER("plan.premBreakdown[0].annualPremium", { transformFn: { type: "currency_to_number", decimals: 0 } })],
  [
    "premium.gst",
    {
      sourceType: "ARRAY_FILTER",
      arrayPath: "plan.premBreakdown.componentBreakdown",
      filters: { type: "^GST$" },
      returnField: "amount",
      transformFn: { type: "currency_to_number", decimals: 0 },
    },
  ],
  [
    "Status",
    {
      sourceType: "CONDITIONAL_LOGIC",
      conditions: [
        { when: "EXISTS", field: "vErrorMessage", then: "Fail" },
        { when: "EXISTS", field: "error", then: "Fail" },
        { when: "EXISTS", field: "message", then: "Fail" },
        { when: "NOT_EXISTS", field: "quoteId", then: "Fail" },
        { when: "NOT_EXISTS", field: "offerId", then: "Fail" },
        { when: "NOT_EXISTS", field: "extQuoteId", then: "Fail" },
        { when: "DEFAULT", then: "Success" },
      ],
    },
  ],
  [
    "ErrorMessage",
    {
      sourceType: "CONDITIONAL_LOGIC",
      conditions: [
        { when: "EXISTS", field: "vErrorMessage", then: USER("vErrorMessage") },
        { when: "EXISTS", field: "error", then: USER("error") },
        { when: "EXISTS", field: "message", then: USER("message") },
        { when: "NOT_EXISTS", field: "quoteId", then: "Kotak could not create the proposal. Please check the details and try again." },
        { when: "NOT_EXISTS", field: "offerId", then: "Kotak could not create the proposal. Please check the details and try again." },
        { when: "NOT_EXISTS", field: "extQuoteId", then: "Kotak could not create the proposal. Please check the details and try again." },
        { when: "DEFAULT", then: "" },
      ],
    },
  ],
];

// ----------------------------- PREP STEP CONFIG ----------------------------
// first source that has a key wins; mappings later in the list overwrite earlier ones
const PREP_CONFIG = {
  sources: [
    { stepCode: "KOTAK_QUOTE_API_CALL", mandatory: false, sourceType: "context", workflowCode: "MTOR_QUOTE_WF" },
    { stepCode: "KOTAK_CKYC_SEARCH", mandatory: false, sourceType: "input", workflowCode: "MTOR_KYC_WF" },
    { stepCode: "KOTAK_CKYC_SEARCH", mandatory: false, sourceType: "output", workflowCode: "MTOR_KYC_WF" },
    { stepCode: "KOTAK_CKYC_STATUS_OVD", mandatory: false, sourceType: "input", workflowCode: "MTOR_KYC_STATUS_WF" },
    { stepCode: "KOTAK_CKYC_STATUS", mandatory: false, sourceType: "input", workflowCode: "MTOR_VALIDATE_OTP_WF" },

  ],
  mappings: [
    { to: "registrationNo", from: "registrationNo" },
    { to: "panNo", from: "panNo" },
    { to: "kycIdType", from: "InputIdType" },
    { to: "kycIdNo", from: "InputIdNo" },
    { to: "tokenId", from: "tokenId" },
    { to: "kycReferenceNo", from: "PartnerRequestId" },
    { to: "kycReferenceNo", from: "partnerRequestId" },
  ],
  mandatory: true,
};

// ----------------------------- STEPS ---------------------------------------
const STEPS = [
  {
    db: "api",
    name: "01 api_registry (KOTAK_PROPOSAL)",
    sql: `
INSERT INTO api_registry
  (id, i_registry_id, name, code, g_product_id, g_sub_product_id, variant_id, description, api_status_id,
   is_active, is_deleted, created_by, updated_by, created_at, updated_at)
VALUES
  (md5('api_registry:KOTAK_PROPOSAL')::uuid::text, '${ID.INSURER}',
   'Kotak Motor Proposal', 'KOTAK_PROPOSAL', '${ID.PRODUCT_MOTOR}', NULL, NULL,
   'Kotak four-wheeler proposal API (offerId + policyHolder + product)',
   '${ID.API_STATUS_ACTIVE}', true, false, 'system', 'system', now(), now())
ON CONFLICT (id) DO UPDATE SET name = EXCLUDED.name, code = EXCLUDED.code, description = EXCLUDED.description,
  is_active = true, is_deleted = false, updated_at = now();
`,
  },
  {
    db: "api",
    name: "02 api_endpoints (OAuth2 auth_config copied from the quote endpoint)",
    sql: `
INSERT INTO api_endpoints
  (id, api_registry_id, environment_id, endpoint_url, protocol_id, auth_type_id, auth_config, timeout_ms,
   is_active, is_deleted, created_by, updated_by, created_at, updated_at)
SELECT md5('api_endpoint:KOTAK_PROPOSAL')::uuid::text,
       md5('api_registry:KOTAK_PROPOSAL')::uuid::text,
       e.environment_id, '__PROPOSAL_URL__', e.protocol_id, e.auth_type_id, e.auth_config, 30000,
       true, false, 'system', 'system', now(), now()
  FROM api_endpoints e
 WHERE e.id = '${ID.QUOTE_ENDPOINT}'
ON CONFLICT (id) DO UPDATE SET endpoint_url = EXCLUDED.endpoint_url, auth_type_id = EXCLUDED.auth_type_id,
  auth_config = EXCLUDED.auth_config, is_active = true, is_deleted = false, updated_at = now();
`,
  },
  {
    db: "api",
    name: "03 request schema",
    sql: `
INSERT INTO schemas
  (id, name, g_product_id, g_sub_product_id, api_category_id, schema_type_id, version,
   json_schema, compatibility_mode_id, effective_from, effective_to,
   is_active, is_deleted, created_by, updated_by, created_at, updated_at)
VALUES
  (md5('schema:KOTAK_PROPOSAL_REQ')::uuid::text, 'KOTAK_PROPOSAL_REQ', '${ID.PRODUCT_MOTOR}', NULL,
   '${ID.CATEGORY_PROPOSAL}', '${ID.DIR_REQUEST}', '1.0',
   $json$
{
  "type": "object",
  "title": "KOTAK_PROPOSAL_REQUEST",
  "required": ["offerId", "agents", "policyHolder", "product"],
  "properties": {
    "offerId": {"type": "string"},
    "agents": {"type": "array", "items": {"type": "object", "properties": {
      "agentNumber": {"type": "string"}, "dealerCode": {"type": "string"},
      "localAgentInfo": {"type": "object", "properties": {"specifiedPersonId": {"type": "string"}}}}}},
    "policyHolder": {"type": "object", "properties": {
      "policyHolderType": {"type": "string"}, "title": {"type": "string"},
      "firstName": {"type": "string"}, "middleName": {"type": "string"}, "lastName": {"type": "string"},
      "gender": {"type": "string"}, "dateOfBirth": {"type": "string"}, "emailId": {"type": "string"},
      "phone": {"type": "object", "properties": {"mobile": {"type": "string"}}},
      "address": {"type": "object", "properties": {"addressLine1": {"type": "string"}, "postalCode": {"type": "string"}}},
      "identification": {"type": "array", "items": {"type": "object", "properties": {
        "idType": {"type": "string"}, "idNumber": {"type": "string"}}}},
      "localPersonInfo": {"type": "object", "properties": {
        "isPoliticallyExposed": {"type": "boolean"},
        "ckyc": {"type": "object", "properties": {"kycReferenceNo": {"type": "string"}}}}}}},
    "product": {"type": "object", "properties": {
      "engineNumber": {"type": "string"}, "vinNumber": {"type": "string"}, "regNumber": {"type": "string"},
      "isFinanced": {"type": "boolean"}, "financeAgreementType": {"type": "string"},
      "financeCompanyName": {"type": "string"}, "financeCompanyAddress": {"type": "string"},
      "loanAccountNumber": {"type": "string"},
      "inspection": {"type": "object", "properties": {"inspectionNumber": {"type": "string"}}},
      "nominee": {"type": "array", "items": {"type": "object", "properties": {
        "firstName": {"type": "string"}, "lastName": {"type": "string"},
        "dateOfBirth": {"type": "string"}, "relationship": {"type": "string"}}}}}}
  }
}
$json$, NULL, now(), NULL, true, false, 'system', 'system', now(), now())
ON CONFLICT (id) DO UPDATE SET json_schema = EXCLUDED.json_schema, is_active = true, is_deleted = false, updated_at = now();
`,
  },
  {
    db: "api",
    name: "04 api_operations (headers copied from the quote operation)",
    sql: `
INSERT INTO api_operations
  (id, api_registry_id, api_endpoint_id, operation_code, api_category_id,
   protocol_id, http_method_id, path_template, request_schema_id, response_schema_id,
   headers_config, version, requires_encryption, is_active, is_deleted,
   created_by, updated_by, created_at, updated_at)
SELECT md5('api_operation:KOTAK_PROPOSAL')::uuid::text,
       md5('api_registry:KOTAK_PROPOSAL')::uuid::text,
       md5('api_endpoint:KOTAK_PROPOSAL')::uuid::text,
       'KOTAK_PROPOSAL', '${ID.CATEGORY_PROPOSAL}',
       o.protocol_id, o.http_method_id, NULL,
       md5('schema:KOTAK_PROPOSAL_REQ')::uuid::text, NULL,
       o.headers_config, '1.0', false, true, false, 'system', 'system', now(), now()
  FROM api_operations o
 WHERE o.id = '${ID.QUOTE_OPERATION}'
ON CONFLICT (id) DO UPDATE SET api_endpoint_id = EXCLUDED.api_endpoint_id, request_schema_id = EXCLUDED.request_schema_id,
  headers_config = EXCLUDED.headers_config, api_category_id = EXCLUDED.api_category_id,
  is_active = true, is_deleted = false, updated_at = now();
`,
  },
  {
    db: "api",
    name: "05 KOTAK_PROPOSAL request mappings (34)",
    sql: mappingSql("kotak-prop-req", ID.DIR_REQUEST, REQUEST_ROWS),
  },
  {
    db: "api",
    name: "06 KOTAK_PROPOSAL response mappings (11)",
    sql: mappingSql("kotak-prop-res", ID.DIR_RESPONSE, RESPONSE_ROWS),
  },
  {
    db: "orch",
    name: "20 workflow steps (MTOR_PROPOSAL_WF: PREP + API call)",
    sql: `
INSERT INTO workflow_steps
  (id, workflow_dictionary_id, step_code, step_name, step_type_id, step_order, is_parallel, is_optional, config,
   is_active, is_deleted, created_by, updated_by, created_at, updated_at)
VALUES
  (md5('wf_step:PREP_KOTAK_PROPOSAL_CTX')::uuid::text, '${ID.PROPOSAL_WF}',
   'PREP_KOTAK_PROPOSAL_CTX', 'Prepare Kotak Proposal Context', '${ID.STEP_TYPE_PREP}', 1, false, false,
   ${J(PREP_CONFIG)},
   true, false, 'system', 'system', now(), now()),
  (md5('wf_step:KOTAK_PROPOSAL')::uuid::text, '${ID.PROPOSAL_WF}',
   'KOTAK_PROPOSAL', 'Kotak Proposal', '${ID.STEP_TYPE_API}', 2, false, false, '{}'::jsonb,
   true, false, 'system', 'system', now(), now())
ON CONFLICT (id) DO UPDATE SET step_name = EXCLUDED.step_name, step_order = EXCLUDED.step_order, config = EXCLUDED.config,
  is_active = true, is_deleted = false, updated_at = now();
`,
  },
  {
    db: "orch",
    name: "21 workflow binding (KOTAK_PROPOSAL -> api_operation)",
    sql: `
INSERT INTO workflow_bindings
  (id, workflow_step_id, binding_type_id, binding_id, environment_id,
   is_active, is_deleted, created_by, updated_by, created_at, updated_at)
VALUES
  (md5('wf_binding:KOTAK_PROPOSAL')::uuid::text, md5('wf_step:KOTAK_PROPOSAL')::uuid::text,
   '${ID.BINDING_TYPE_API}', md5('api_operation:KOTAK_PROPOSAL')::uuid::text,
   '${ID.ORCH_ENV}', true, false, 'system', 'system', now(), now())
ON CONFLICT (id) DO UPDATE SET binding_id = EXCLUDED.binding_id, is_active = true, is_deleted = false, updated_at = now();
`,
  },
  {
    db: "orch",
    name: "22 insurer_workflow_config (Kotak -> PREP, API call, shared UPDATE_PROPOSAL_RECORD)",
    sql: `
INSERT INTO insurer_workflow_config
  (id, i_registry_id, workflow_id, workflow_step_id,
   is_active, is_deleted, created_by, updated_by, created_at, updated_at)
VALUES
  (md5('iwc:PREP_KOTAK_PROPOSAL_CTX')::uuid::text, '${ID.INSURER}', '${ID.PROPOSAL_WF}', md5('wf_step:PREP_KOTAK_PROPOSAL_CTX')::uuid::text, true, false, 'system', 'system', now(), now()),
  (md5('iwc:KOTAK_PROPOSAL')::uuid::text, '${ID.INSURER}', '${ID.PROPOSAL_WF}', md5('wf_step:KOTAK_PROPOSAL')::uuid::text, true, false, 'system', 'system', now(), now()),
  (md5('iwc:KOTAK_UPDATE_PROPOSAL_RECORD')::uuid::text, '${ID.INSURER}', '${ID.PROPOSAL_WF}', '${ID.UPDATE_PROPOSAL_STEP}', true, false, 'system', 'system', now(), now())
ON CONFLICT (id) DO UPDATE SET workflow_step_id = EXCLUDED.workflow_step_id, is_active = true, is_deleted = false, updated_at = now();
`,
  },
];

// ---------------------------------------------------------------------------

function render(sql) {
  const all = {
    ...SECRETS,
    __AGENT_NUMBER__: KOTAK.AGENT_NUMBER,
    __DEALER_CODE__: KOTAK.DEALER_CODE,
    __DEFAULT_REG_NUMBER__: KOTAK.DEFAULT_REG_NUMBER,
  };
  let out = sql;
  for (const [k, v] of Object.entries(all)) out = out.split(k).join(v);
  return out;
}

const VERIFY = {
  api: [
    ["operation (expect 1 row: KOTAK_PROPOSAL, token header X-Z-Auth-Token)",
      `SELECT o.operation_code, e.endpoint_url, e.auth_config->>'headerName' AS token_header, o.is_active
      FROM api_operations o JOIN api_endpoints e ON e.id = o.api_endpoint_id
      WHERE o.id = md5('api_operation:KOTAK_PROPOSAL')::uuid::text`],
    ["Kotak proposal mappings (expect request 34, response 11)",
      `SELECT CASE m.data_direction_id WHEN '${ID.DIR_REQUEST}' THEN 'request' ELSE 'response' END AS direction, count(*) AS rows
      FROM field_mappings m
      WHERE m.i_registry_id = '${ID.INSURER}' AND m.api_category_id = '${ID.CATEGORY_PROPOSAL}' AND m.is_active AND NOT m.is_deleted
        AND (m.id::text IN (SELECT md5('kotak-prop-req-' || x)::uuid::text FROM unnest(ARRAY[${REQUEST_ROWS.map((r) => "'" + r[0] + "'").join(",")}]) x)
          OR m.id::text IN (SELECT md5('kotak-prop-res-' || x)::uuid::text FROM unnest(ARRAY[${RESPONSE_ROWS.map((r) => "'" + r[0] + "'").join(",")}]) x))
      GROUP BY 1 ORDER BY 1`],
  ],
  orch: [
    ["proposal wiring (expect 3 rows, orders 1 / 2 / 3, KOTAK_PROPOSAL has a binding)",
      `SELECT s.step_order, s.step_code, (b.binding_id IS NOT NULL) AS has_binding
      FROM insurer_workflow_config c
      JOIN workflow_steps s ON s.id = c.workflow_step_id
      LEFT JOIN workflow_bindings b ON b.workflow_step_id = s.id
      WHERE c.i_registry_id = '${ID.INSURER}' AND c.workflow_id = '${ID.PROPOSAL_WF}' AND c.is_active AND NOT c.is_deleted
      ORDER BY s.step_order`],
  ],
};

async function main() {
  let Client;
  if (!DRY) {
    try { ({ Client } = require("pg")); }
    catch (_) { console.error("Missing dependency 'pg'. Run:  pnpm add -D -w pg"); process.exit(1); }
  }

  const steps = STEPS.filter((s) => !ONLY || s.db === ONLY);
  console.log(`Kotak PROPOSAL seed: ${steps.length} steps${DRY ? " (dry run)" : ""}\n`);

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
      try { await c.query("ROLLBACK"); } catch (_) { }
      failed++;
      console.error(`  x ${label}\n      ${e.message}${e.detail ? "\n      " + e.detail : ""}`);
      if (/foreign key|does not exist|null value/i.test(e.message)) {
        console.error("      (hint: the Kotak quote seed / CKYC seed / base workflow data must be loaded first)");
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

  for (const c of Object.values(clients)) await c.end().catch(() => { });
  if (!DRY) {
    console.log(failed ? `\nFinished with ${failed} failed step(s).` : "\nDone. Restart orchestration-svc and api-engine-svc so cached mappings / step config reload.");
    if (skippedDbs.size) console.log(`Skipped (not reachable): ${[...skippedDbs].join(", ")}`);
  }
  process.exit(failed ? 1 : 0);
}

if (require.main === module) {
  main().catch((e) => { console.error(e); process.exit(1); });
}

module.exports = { STEPS, render, REQUEST_ROWS, RESPONSE_ROWS };