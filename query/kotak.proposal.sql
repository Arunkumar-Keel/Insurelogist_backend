-- =====================================================================================
-- Zurich Kotak 4-wheeler  -  PROPOSAL integration  (UAT)
-- Run the blocks IN ORDER. Every block is re-runnable (upsert). Check the SELECT at the end of each block.
--
-- Reused IDs (all taken from your quote / CKYC seeds):
--   Kotak insurer registry ........ bf55a922-22dc-5b90-af92-1065751d059a
--   Motor product ................. 683ce302-7eae-404c-ae21-21059d07a283
--   Proposal api category ......... 9ba281ae-45e5-48b4-b93f-dd981461cf7d   (same one Chola / Godigit use)
--   Quote api_endpoint (OAuth2) ... 7cceb9fd-411a-5fb7-856b-df2ad90fa10c   (token + secrets are COPIED from it, not retyped)
--   Quote api_operation ........... 38a41e48-a489-5a79-bfa5-e729570f4e1b   (headers are COPIED from it)
--   MTOR_PROPOSAL_WF .............. dcbf0041-e9a2-4d7b-92c0-a3bef527b95d
--   MTOR_QUOTE_WF ................. f192f2e9-ce3c-40ff-b9b5-8136b00c06b1
--   shared UPDATE_PROPOSAL_RECORD . e06988d2-ab8a-4b62-b54e-497981cef59e
--
-- ASSUMPTIONS to confirm (marked  >>> CHECK  below):
--   1. kycReferenceNo  <- Kotak CKYC "tokenId" (search output).  Change block 8 if Kotak says otherwise.
--   2. dealerCode      <- static "HONDA" (as in the curl). Make it dynamic if it changes per make.
--   3. PAN             <- KYC page panNo. If customer did KYC with Aadhaar/DL, panNo is empty.
-- =====================================================================================


-- =====================================================================================
-- BLOCK 1   RUN ON: api_engine DB      api_registry
-- =====================================================================================
BEGIN;
INSERT INTO api_registry
  (id, i_registry_id, name, code, g_product_id, g_sub_product_id, variant_id, description, api_status_id,
   is_active, is_deleted, created_by, updated_by, created_at, updated_at)
VALUES
  (md5('api_registry:KOTAK_PROPOSAL')::uuid::text, 'bf55a922-22dc-5b90-af92-1065751d059a',
   'Kotak Motor Proposal', 'KOTAK_PROPOSAL', '683ce302-7eae-404c-ae21-21059d07a283', NULL, NULL,
   'Kotak four-wheeler proposal (quote) API - offerId + policyHolder + product',
   'a46a7b1c-e5b9-49ca-9832-08da7c80574b', true, false, 'system', 'system', now(), now())
ON CONFLICT (id) DO UPDATE SET name = EXCLUDED.name, code = EXCLUDED.code, description = EXCLUDED.description,
  is_active = true, is_deleted = false, updated_at = now();

SELECT id, code FROM api_registry WHERE code = 'KOTAK_PROPOSAL';
COMMIT;


-- =====================================================================================
-- BLOCK 2   RUN ON: api_engine DB      api_endpoint  (same OAuth2 token as the quote, header X-Z-Auth-Token)
-- =====================================================================================
BEGIN;
INSERT INTO api_endpoints
  (id, api_registry_id, environment_id, endpoint_url, protocol_id, auth_type_id, auth_config, timeout_ms,
   is_active, is_deleted, created_by, updated_by, created_at, updated_at)
SELECT md5('api_endpoint:KOTAK_PROPOSAL')::uuid::text,
       md5('api_registry:KOTAK_PROPOSAL')::uuid::text,
       e.environment_id,
       'https://api.edge-nonprod.zurichkotak.com/zin/apdn/e/partner/uat/api/in/motor/four-wheeler/quote',
       e.protocol_id, e.auth_type_id, e.auth_config, 30000,
       true, false, 'system', 'system', now(), now()
  FROM api_endpoints e
 WHERE e.id = '7cceb9fd-411a-5fb7-856b-df2ad90fa10c'
ON CONFLICT (id) DO UPDATE SET endpoint_url = EXCLUDED.endpoint_url, auth_type_id = EXCLUDED.auth_type_id,
  auth_config = EXCLUDED.auth_config, is_active = true, is_deleted = false, updated_at = now();

SELECT endpoint_url, auth_config->>'headerName' AS token_header FROM api_endpoints
 WHERE id = md5('api_endpoint:KOTAK_PROPOSAL')::uuid::text;      -- expect X-Z-Auth-Token
COMMIT;


-- =====================================================================================
-- BLOCK 3   RUN ON: api_engine DB      request schema
-- =====================================================================================
BEGIN;
INSERT INTO schemas
  (id, name, g_product_id, g_sub_product_id, api_category_id, schema_type_id, version,
   json_schema, compatibility_mode_id, effective_from, effective_to,
   is_active, is_deleted, created_by, updated_by, created_at, updated_at)
VALUES
  (md5('schema:KOTAK_PROPOSAL_REQ')::uuid::text, 'KOTAK_PROPOSAL_REQ', '683ce302-7eae-404c-ae21-21059d07a283', NULL,
   '9ba281ae-45e5-48b4-b93f-dd981461cf7d', '17af23e2-7c41-4cec-8457-5a4c3b991dbb', '1.0',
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
      "nominee": {"type": "array", "items": {"type": "object", "properties": {
        "firstName": {"type": "string"}, "lastName": {"type": "string"},
        "dateOfBirth": {"type": "string"}, "relationship": {"type": "string"}}}}}}
  }
}
$json$, NULL, now(), NULL, true, false, 'system', 'system', now(), now())
ON CONFLICT (id) DO UPDATE SET json_schema = EXCLUDED.json_schema, is_active = true, is_deleted = false, updated_at = now();
COMMIT;


-- =====================================================================================
-- BLOCK 4   RUN ON: api_engine DB      api_operation  (headers copied from the quote operation)
-- =====================================================================================
BEGIN;
INSERT INTO api_operations
  (id, api_registry_id, api_endpoint_id, operation_code, api_category_id,
   protocol_id, http_method_id, path_template, request_schema_id, response_schema_id,
   headers_config, version, requires_encryption, is_active, is_deleted,
   created_by, updated_by, created_at, updated_at)
SELECT md5('api_operation:KOTAK_PROPOSAL')::uuid::text,
       md5('api_registry:KOTAK_PROPOSAL')::uuid::text,
       md5('api_endpoint:KOTAK_PROPOSAL')::uuid::text,
       'KOTAK_PROPOSAL', '9ba281ae-45e5-48b4-b93f-dd981461cf7d',
       o.protocol_id, o.http_method_id, NULL,
       md5('schema:KOTAK_PROPOSAL_REQ')::uuid::text, NULL,
       o.headers_config, '1.0', false, true, false, 'system', 'system', now(), now()
  FROM api_operations o
 WHERE o.id = '38a41e48-a489-5a79-bfa5-e729570f4e1b'
ON CONFLICT (id) DO UPDATE SET api_endpoint_id = EXCLUDED.api_endpoint_id, request_schema_id = EXCLUDED.request_schema_id,
  headers_config = EXCLUDED.headers_config, api_category_id = EXCLUDED.api_category_id,
  is_active = true, is_deleted = false, updated_at = now();

SELECT operation_code, headers_config FROM api_operations WHERE id = md5('api_operation:KOTAK_PROPOSAL')::uuid::text;
COMMIT;


-- =====================================================================================
-- BLOCK 5   RUN ON: api_engine DB      REQUEST field mappings
--   Inputs come from: the proposal form (workFlowInPut) + PREP step in block 8
--   (registrationNo, panNo, ckycFirstName/Middle/Last, tokenId)
-- =====================================================================================
BEGIN;
INSERT INTO field_mappings
  (id, field_id, i_registry_id, api_category_id, external_field_path, data_direction_id,
   transform_fn_id, is_external_only_field, mapping_config, is_array_mapping, array_depth, version,
   is_active, is_deleted, created_by, updated_by, created_at, updated_at)
SELECT md5('kotak-prop-req-' || t.p)::uuid::text, NULL, 'bf55a922-22dc-5b90-af92-1065751d059a',
       '9ba281ae-45e5-48b4-b93f-dd981461cf7d', t.p, '17af23e2-7c41-4cec-8457-5a4c3b991dbb', NULL, false,
       t.cfg::jsonb, false, 0, '1.0', true, false, 'system', 'system', now(), now()
FROM (VALUES
 ('offerId',
  $j${"sourceType":"USER_INPUT","sourcePath":"quoteId"}$j$),
 ('agents[0].agentNumber',
  $j${"sourceType":"STATIC_VALUE","value":"3224530000"}$j$),
 ('agents[0].dealerCode',                                   -- >>> CHECK: static as in the curl
  $j${"sourceType":"STATIC_VALUE","value":"HONDA"}$j$),
 ('agents[0].localAgentInfo.specifiedPersonId',
  $j${"sourceType":"STATIC_VALUE","value":""}$j$),

 ('policyHolder.policyHolderType',
  $j${"sourceType":"CONDITIONAL_LOGIC","conditions":[
      {"when":"EQUALS","field":"customerType","equals":"Corporate","then":"BUSINESS"},
      {"when":"DEFAULT","then":"PERSON"}]}$j$),
 ('policyHolder.title',                                     -- "Mr." -> "Mr"
  $j${"sourceType":"USER_INPUT","sourcePath":"Title","transformFn":{"type":"regex_replace","pattern":"\\.$","replacement":""}}$j$),
 ('policyHolder.firstName',
  $j${"sourceType":"CONDITIONAL_LOGIC","conditions":[
      {"when":"EQUALS","field":"customerType","equals":"Corporate","then":{"sourceType":"USER_INPUT","sourcePath":"companyName"}},
      {"when":"NOT_EMPTY","field":"ckycFirstName","then":{"sourceType":"USER_INPUT","sourcePath":"ckycFirstName"}},
      {"when":"DEFAULT","then":{"sourceType":"USER_INPUT","sourcePath":"firstName"}}]}$j$),
 ('policyHolder.middleName',
  $j${"sourceType":"CONDITIONAL_LOGIC","conditions":[
      {"when":"EQUALS","field":"customerType","equals":"Corporate","then":{"sourceType":"STATIC_VALUE","value":""}},
      {"when":"NOT_EMPTY","field":"ckycMiddleName","then":{"sourceType":"USER_INPUT","sourcePath":"ckycMiddleName"}},
      {"when":"DEFAULT","then":{"sourceType":"STATIC_VALUE","value":""}}]}$j$),
 ('policyHolder.lastName',
  $j${"sourceType":"CONDITIONAL_LOGIC","conditions":[
      {"when":"EQUALS","field":"customerType","equals":"Corporate","then":{"sourceType":"STATIC_VALUE","value":""}},
      {"when":"NOT_EMPTY","field":"ckycLastName","then":{"sourceType":"USER_INPUT","sourcePath":"ckycLastName"}},
      {"when":"DEFAULT","then":{"sourceType":"STATIC_VALUE","value":""}}]}$j$),
 ('policyHolder.gender',
  $j${"sourceType":"CONDITIONAL_LOGIC","conditions":[
      {"when":"EQUALS","field":"customerType","equals":"Corporate","then":{"sourceType":"STATIC_VALUE","value":""}},
      {"when":"DEFAULT","then":{"sourceType":"USER_INPUT","sourcePath":"gender","default":""}}]}$j$),
 ('policyHolder.dateOfBirth',                               -- Individual dob / Corporate doj, as YYYY-MM-DD
  $j${"sourceType":"CONDITIONAL_LOGIC","conditions":[
      {"when":"EQUALS","field":"customerType","equals":"Corporate","then":{"sourceType":"USER_INPUT","sourcePath":"doj","transformFn":{"type":"date_format","format":"YYYY-MM-DD"}}},
      {"when":"DEFAULT","then":{"sourceType":"USER_INPUT","sourcePath":"dob","transformFn":{"type":"date_format","format":"YYYY-MM-DD"}}}]}$j$),
 ('policyHolder.emailId',
  $j${"sourceType":"USER_INPUT","sourcePath":"Email"}$j$),
 ('policyHolder.phone.mobile',
  $j${"sourceType":"USER_INPUT","sourcePath":"mobileNo"}$j$),
 ('policyHolder.address.addressLine1',
  $j${"sourceType":"USER_INPUT","sourcePath":"address"}$j$),
 ('policyHolder.address.postalCode',
  $j${"sourceType":"USER_INPUT","sourcePath":"pincode"}$j$),
 ('policyHolder.identification[0].idType',
  $j${"sourceType":"STATIC_VALUE","value":"PAN"}$j$),
 ('policyHolder.identification[0].idNumber',               -- >>> CHECK: empty if KYC was done with a non-PAN proof
  $j${"sourceType":"USER_INPUT","sourcePath":"panNo","default":""}$j$),
 ('policyHolder.identification[1].idType',
  $j${"sourceType":"STATIC_VALUE","value":"GSTIN"}$j$),
 ('policyHolder.identification[1].idNumber',
  $j${"sourceType":"USER_INPUT","sourcePath":"GSTIN","default":""}$j$),
 ('policyHolder.localPersonInfo.isPoliticallyExposed',
  $j${"sourceType":"STATIC_VALUE","value":false}$j$),
 ('policyHolder.localPersonInfo.ckyc.kycReferenceNo',      -- >>> CHECK: assumed = CKYC tokenId
  $j${"sourceType":"USER_INPUT","sourcePath":"tokenId","default":""}$j$),

 ('product.engineNumber',
  $j${"sourceType":"USER_INPUT","sourcePath":"engineNo"}$j$),
 ('product.vinNumber',
  $j${"sourceType":"USER_INPUT","sourcePath":"chassisNo"}$j$),
 ('product.regNumber',
  $j${"sourceType":"USER_INPUT","sourcePath":"registrationNo","default":""}$j$),
 ('product.isFinanced',
  $j${"sourceType":"USER_INPUT","sourcePath":"isFinancierDetails","default":false}$j$),
 ('product.financeAgreementType',
  $j${"sourceType":"USER_INPUT","sourcePath":"financingType","default":""}$j$),
 ('product.financeCompanyName',
  $j${"sourceType":"USER_INPUT","sourcePath":"financierName","default":""}$j$),
 ('product.financeCompanyAddress',
  $j${"sourceType":"USER_INPUT","sourcePath":"financierAddress","default":""}$j$),
 ('product.loanAccountNumber',
  $j${"sourceType":"STATIC_VALUE","value":""}$j$),

 ('product.nominee[0].firstName',                           -- "Ram Kumar" -> "Ram" ; one word stays as is (curl uses testt / testt)
  $j${"sourceType":"USER_INPUT","sourcePath":"nomineeFirstName","default":"","transformFn":{"type":"regex_replace","pattern":"\\s+\\S+$","replacement":""}}$j$),
 ('product.nominee[0].lastName',
  $j${"sourceType":"USER_INPUT","sourcePath":"nomineeFirstName","default":"","transformFn":{"type":"regex_replace","pattern":"^.*\\s","replacement":""}}$j$),
 ('product.nominee[0].dateOfBirth',
  $j${"sourceType":"USER_INPUT","sourcePath":"nomineeDob","default":"","transformFn":{"type":"date_format","format":"YYYY-MM-DD"}}$j$),
 ('product.nominee[0].relationship',
  $j${"sourceType":"USER_INPUT","sourcePath":"nomineeRelation","default":"Others"}$j$)
) AS t(p, cfg)
ON CONFLICT (id) DO UPDATE SET mapping_config = EXCLUDED.mapping_config, is_active = true, is_deleted = false, updated_at = now();

SELECT count(*) AS request_rows FROM field_mappings
 WHERE i_registry_id = 'bf55a922-22dc-5b90-af92-1065751d059a' AND api_category_id = '9ba281ae-45e5-48b4-b93f-dd981461cf7d'
   AND data_direction_id = '17af23e2-7c41-4cec-8457-5a4c3b991dbb' AND is_active AND NOT is_deleted;   -- expect 34
COMMIT;


-- =====================================================================================
-- BLOCK 6   RUN ON: api_engine DB      RESPONSE field mappings
--   Curl response:  quoteId, offerId, effectiveDate, expiryDate, plan.payablePremium, plan.premBreakdown[]
-- =====================================================================================
BEGIN;
INSERT INTO field_mappings
  (id, field_id, i_registry_id, api_category_id, external_field_path, data_direction_id,
   transform_fn_id, is_external_only_field, mapping_config, is_array_mapping, array_depth, version,
   is_active, is_deleted, created_by, updated_by, created_at, updated_at)
SELECT md5('kotak-prop-res-' || t.p)::uuid::text, NULL, 'bf55a922-22dc-5b90-af92-1065751d059a',
       '9ba281ae-45e5-48b4-b93f-dd981461cf7d', t.p, 'f964791f-e795-41f2-8ca9-2635bd2b1c80', NULL, false,
       t.cfg::jsonb, false, 0, '1.0', true, false, 'system', 'system', now(), now()
FROM (VALUES
 ('proposalId',          $j${"sourceType":"USER_INPUT","sourcePath":"quoteId"}$j$),
 ('proposalNumber',      $j${"sourceType":"USER_INPUT","sourcePath":"quoteId"}$j$),
 ('quoteNumber',         $j${"sourceType":"USER_INPUT","sourcePath":"offerId"}$j$),
 ('policyDetails.policyStartDate', $j${"sourceType":"USER_INPUT","sourcePath":"effectiveDate"}$j$),
 ('policyDetails.policyEndDate',   $j${"sourceType":"USER_INPUT","sourcePath":"expiryDate"}$j$),
 ('premium.totalPremium',
  $j${"sourceType":"USER_INPUT","sourcePath":"plan.payablePremium","transformFn":{"type":"currency_to_number","decimals":0}}$j$),
 ('premium.netPremium',
  $j${"sourceType":"USER_INPUT","sourcePath":"plan.premBreakdown[0].annualPremium","transformFn":{"type":"currency_to_number","decimals":0}}$j$),
 ('premium.gst',
  $j${"sourceType":"ARRAY_FILTER","arrayPath":"plan.premBreakdown.componentBreakdown","filters":{"type":"^GST$"},"returnField":"amount","transformFn":{"type":"currency_to_number","decimals":0}}$j$),
 ('Status',
  $j${"sourceType":"CONDITIONAL_LOGIC","conditions":[
      {"when":"EXISTS","field":"vErrorMessage","then":"Fail"},
      {"when":"EXISTS","field":"error","then":"Fail"},
      {"when":"EXISTS","field":"message","then":"Fail"},
      {"when":"NOT_EXISTS","field":"quoteId","then":"Fail"},
      {"when":"DEFAULT","then":"Success"}]}$j$),
 ('ErrorMessage',
  $j${"sourceType":"CONDITIONAL_LOGIC","conditions":[
      {"when":"EXISTS","field":"vErrorMessage","then":{"sourceType":"USER_INPUT","sourcePath":"vErrorMessage"}},
      {"when":"EXISTS","field":"error","then":{"sourceType":"USER_INPUT","sourcePath":"error"}},
      {"when":"EXISTS","field":"message","then":{"sourceType":"USER_INPUT","sourcePath":"message"}},
      {"when":"NOT_EXISTS","field":"quoteId","then":"Kotak could not create the proposal. Please check the details and try again."},
      {"when":"DEFAULT","then":""}]}$j$)
) AS t(p, cfg)
ON CONFLICT (id) DO UPDATE SET mapping_config = EXCLUDED.mapping_config, is_active = true, is_deleted = false, updated_at = now();

SELECT external_field_path FROM field_mappings
 WHERE i_registry_id = 'bf55a922-22dc-5b90-af92-1065751d059a' AND api_category_id = '9ba281ae-45e5-48b4-b93f-dd981461cf7d'
   AND data_direction_id = 'f964791f-e795-41f2-8ca9-2635bd2b1c80' AND is_active AND NOT is_deleted
   AND id IN (SELECT md5('kotak-prop-res-' || x)::uuid::text FROM unnest(ARRAY['proposalId','proposalNumber','quoteNumber','policyDetails.policyStartDate','policyDetails.policyEndDate','premium.totalPremium','premium.netPremium','premium.gst','Status','ErrorMessage']) x)
 ORDER BY 1;   -- expect 10 rows
COMMIT;


-- =====================================================================================
-- BLOCK 7   RUN ON: orchestration-svc DB      steps + bindings + insurer config  (MTOR_PROPOSAL_WF)
--   Order:  PREP_KOTAK_PROPOSAL_CTX (1)  ->  KOTAK_PROPOSAL (2)  ->  shared UPDATE_PROPOSAL_RECORD (3)
--   NOTE: the binding_id below is the api_operation id created in BLOCK 4 (md5('api_operation:KOTAK_PROPOSAL')).
-- =====================================================================================
BEGIN;

-- 7a. PREP context: pulls registration no. from the quote call, name / PAN / token from the CKYC call
INSERT INTO workflow_steps
  (id, workflow_dictionary_id, step_code, step_name, step_type_id, step_order, is_parallel, is_optional, config,
   is_active, is_deleted, created_by, updated_by, created_at, updated_at)
VALUES
  (md5('wf_step:PREP_KOTAK_PROPOSAL_CTX')::uuid::text, 'dcbf0041-e9a2-4d7b-92c0-a3bef527b95d',
   'PREP_KOTAK_PROPOSAL_CTX', 'Prepare Kotak Proposal Context', 'ccacccb0-7bb8-4f2e-8c84-e88dc43955f2', 1, false, false,
   $j${
  "sources": [
    {"stepCode": "KOTAK_QUOTE_API_CALL", "mandatory": true,  "sourceType": "input",  "workflowCode": "MTOR_QUOTE_WF"},
    {"stepCode": "KOTAK_CKYC_SEARCH",    "mandatory": false, "sourceType": "input",  "workflowCode": "MTOR_KYC_WF"},
    {"stepCode": "KOTAK_CKYC_SEARCH",    "mandatory": false, "sourceType": "output", "workflowCode": "MTOR_KYC_WF"}
  ],
  "mappings": [
    {"to": "registrationNo",  "from": "registrationNo"},
    {"to": "panNo",           "from": "panNo"},
    {"to": "ckycFirstName",   "from": "ckycFirstName"},
    {"to": "ckycMiddleName",  "from": "ckycMiddleName"},
    {"to": "ckycLastName",    "from": "ckycLastName"},
    {"to": "tokenId",         "from": "tokenId"}
  ],
  "mandatory": true
}$j$::jsonb, true, false, 'system', 'system', now(), now())
ON CONFLICT (id) DO UPDATE SET config = EXCLUDED.config, step_order = EXCLUDED.step_order, is_active = true, is_deleted = false, updated_at = now();

-- 7b. API step
INSERT INTO workflow_steps
  (id, workflow_dictionary_id, step_code, step_name, step_type_id, step_order, is_parallel, is_optional, config,
   is_active, is_deleted, created_by, updated_by, created_at, updated_at)
VALUES
  (md5('wf_step:KOTAK_PROPOSAL')::uuid::text, 'dcbf0041-e9a2-4d7b-92c0-a3bef527b95d',
   'KOTAK_PROPOSAL', 'Kotak Proposal', '9a1b2c44-4d11-4b0b-a111-3eab90102021', 2, false, false, '{}'::jsonb,
   true, false, 'system', 'system', now(), now())
ON CONFLICT (id) DO UPDATE SET step_order = EXCLUDED.step_order, is_active = true, is_deleted = false, updated_at = now();

-- 7c. binding: API step -> api_operation (api_engine DB id, same md5 rule)
INSERT INTO workflow_bindings
  (id, workflow_step_id, binding_type_id, binding_id, environment_id,
   is_active, is_deleted, created_by, updated_by, created_at, updated_at)
VALUES
  (md5('wf_binding:KOTAK_PROPOSAL')::uuid::text, md5('wf_step:KOTAK_PROPOSAL')::uuid::text,
   'a1c9b001-1f55-4f12-9a21-5aef10204041', md5('api_operation:KOTAK_PROPOSAL')::uuid::text,
   '18bbb0bb-828f-4bed-9d3e-cf9d1fb4d8bd', true, false, 'system', 'system', now(), now())
ON CONFLICT (id) DO UPDATE SET binding_id = EXCLUDED.binding_id, is_active = true, is_deleted = false, updated_at = now();

-- 7d. link Kotak to the 3 steps (UPDATE_PROPOSAL_RECORD is the existing shared step)
INSERT INTO insurer_workflow_config
  (id, i_registry_id, workflow_id, workflow_step_id, is_active, is_deleted, created_by, updated_by, created_at, updated_at)
VALUES
  (md5('iwc:PREP_KOTAK_PROPOSAL_CTX')::uuid::text, 'bf55a922-22dc-5b90-af92-1065751d059a',
   'dcbf0041-e9a2-4d7b-92c0-a3bef527b95d', md5('wf_step:PREP_KOTAK_PROPOSAL_CTX')::uuid::text, true, false, 'system', 'system', now(), now()),
  (md5('iwc:KOTAK_PROPOSAL')::uuid::text, 'bf55a922-22dc-5b90-af92-1065751d059a',
   'dcbf0041-e9a2-4d7b-92c0-a3bef527b95d', md5('wf_step:KOTAK_PROPOSAL')::uuid::text, true, false, 'system', 'system', now(), now()),
  (md5('iwc:KOTAK_UPDATE_PROPOSAL_RECORD')::uuid::text, 'bf55a922-22dc-5b90-af92-1065751d059a',
   'dcbf0041-e9a2-4d7b-92c0-a3bef527b95d', 'e06988d2-ab8a-4b62-b54e-497981cef59e', true, false, 'system', 'system', now(), now())
ON CONFLICT (id) DO UPDATE SET is_active = true, is_deleted = false, updated_at = now();

-- check: expect 3 rows (order 1, 2, 3)
SELECT s.step_order, s.step_code, b.binding_id
  FROM insurer_workflow_config c
  JOIN workflow_steps s ON s.id = c.workflow_step_id
  LEFT JOIN workflow_bindings b ON b.workflow_step_id = s.id
 WHERE c.i_registry_id = 'bf55a922-22dc-5b90-af92-1065751d059a'
   AND c.workflow_id = 'dcbf0041-e9a2-4d7b-92c0-a3bef527b95d' AND c.is_active AND NOT c.is_deleted
 ORDER BY s.step_order;
COMMIT;


-- =====================================================================================
-- BLOCK 8 (only if Kotak says kycReferenceNo is NOT the CKYC tokenId)   RUN ON: api_engine DB
--   Example: take it from the Verify output field cKycNumber instead (change PREP mapping in block 7a too).
-- =====================================================================================
-- UPDATE field_mappings
--    SET mapping_config = '{"sourceType":"USER_INPUT","sourcePath":"<YOUR_FIELD>","default":""}'::jsonb, updated_at = now()
--  WHERE id = md5('kotak-prop-req-policyHolder.localPersonInfo.ckyc.kycReferenceNo')::uuid::text;


-- =====================================================================================
-- ROLLBACK  (disable only, nothing is deleted)
--   api_engine DB:  UPDATE api_registry SET is_active=false WHERE code='KOTAK_PROPOSAL';
--   orchestration:  UPDATE insurer_workflow_config SET is_active=false
--                    WHERE id IN (md5('iwc:PREP_KOTAK_PROPOSAL_CTX')::uuid::text, md5('iwc:KOTAK_PROPOSAL')::uuid::text,
--                                 md5('iwc:KOTAK_UPDATE_PROPOSAL_RECORD')::uuid::text);
-- =====================================================================================


-- =====================================================================================
-- Kotak PROPOSAL  -  FIX 3   kycReferenceNo is empty
--
-- Why it can be empty: the PREP step only reads step instances whose status is "completed".
-- On the vKYC/OVD path the CKYC Search call answers vStatus = Failed (with a vKYCURL), so that Search step
-- may be saved as "failed" and is then skipped. The Status call after vKYC (KOTAK_CKYC_STATUS_OVD) always
-- completes and its input holds the same partnerRequestId (the page sends it), so it is added as a 2nd source.
--
-- D1 = look first (orchestration DB)      D2 = fix (orchestration DB)
-- After D2: restart orchestration-svc (step config is cached), then submit the proposal again. No new KYC needed.
-- =====================================================================================


-- =====================================================================================
-- D1   RUN ON: orchestration-svc DB      read-only check (latest 10 Kotak CKYC step runs)
--   Look at: step_status, and which of out_prid / in_prid / in_PRID holds the REQ... value.
-- =====================================================================================
SELECT wd.code AS workflow, s.step_code, si.step_status, si.completed_at,
       si.output_data->>'partnerRequestId' AS out_prid,
       si.input_data->>'partnerRequestId'  AS in_prid,
       si.input_data->>'PartnerRequestId'  AS in_PRID
  FROM workflow_step_instances si
  JOIN workflow_steps s          ON s.id  = si.workflow_step_id
  JOIN workflow_instances wi     ON wi.id = si.workflow_instance_id
  JOIN workflow_dictionary wd    ON wd.id = wi.workflow_dictionary_id
 WHERE s.step_code LIKE '%KOTAK_CKYC%'
 ORDER BY si.created_at DESC
 LIMIT 10;


-- =====================================================================================
-- D2   RUN ON: orchestration-svc DB      PREP step: add the Status-after-vKYC / OTP-status sources
--   First source that has the value wins: Search output -> Status(after vKYC) input -> Status(OTP flow) input
-- =====================================================================================
BEGIN;
UPDATE workflow_steps SET config = $j${
  "sources": [
    {"stepCode": "KOTAK_QUOTE_API_CALL",  "mandatory": true,  "sourceType": "input",  "workflowCode": "MTOR_QUOTE_WF"},
    {"stepCode": "KOTAK_CKYC_SEARCH",     "mandatory": false, "sourceType": "input",  "workflowCode": "MTOR_KYC_WF"},
    {"stepCode": "KOTAK_CKYC_SEARCH",     "mandatory": false, "sourceType": "output", "workflowCode": "MTOR_KYC_WF"},
    {"stepCode": "KOTAK_CKYC_STATUS_OVD", "mandatory": false, "sourceType": "input",  "workflowCode": "MTOR_KYC_STATUS_WF"},
    {"stepCode": "KOTAK_CKYC_STATUS",     "mandatory": false, "sourceType": "input",  "workflowCode": "MTOR_VALIDATE_OTP_WF"}
  ],
  "mappings": [
    {"to": "registrationNo",  "from": "registrationNo"},
    {"to": "panNo",           "from": "panNo"},
    {"to": "kycIdType",       "from": "InputIdType"},
    {"to": "kycIdNo",         "from": "InputIdNo"},
    {"to": "tokenId",         "from": "tokenId"},
    {"to": "kycReferenceNo",  "from": "PartnerRequestId"},
    {"to": "kycReferenceNo",  "from": "partnerRequestId"}
  ],
  "mandatory": true
}$j$::jsonb, updated_at = now()
 WHERE id = md5('wf_step:PREP_KOTAK_PROPOSAL_CTX')::uuid::text;

SELECT step_code, jsonb_array_length(config->'sources') AS sources, jsonb_array_length(config->'mappings') AS mappings
  FROM workflow_steps WHERE id = md5('wf_step:PREP_KOTAK_PROPOSAL_CTX')::uuid::text;   -- expect 5 and 7
COMMIT;


UPDATE field_mappings SET mapping_config =
$j${"sourceType":"CONDITIONAL_LOGIC","conditions":[{"when":"NOT_EMPTY","field":"registrationNo","then":{"sourceType":"USER_INPUT","sourcePath":"registrationNo","transformFn":{"type":"regex_replace","pattern":"[^A-Za-z0-9]","replacement":""}}},{"when":"DEFAULT","then":"NEW"}],"transformFn":{"type":"to_upper"}}$j$::jsonb,
updated_at = now()
WHERE id = md5('kotak-prop-req-product.regNumber')::uuid::text;


UPDATE workflow_steps
   SET config = jsonb_set(config, '{sources}', (config->'sources') || $j$[{"stepCode":"KOTAK_QUOTE_API_CALL","mandatory":false,"sourceType":"context","workflowCode":"MTOR_QUOTE_WF"}]$j$::jsonb),
       updated_at = now()
 WHERE id = md5('wf_step:PREP_KOTAK_PROPOSAL_CTX')::uuid::text
   AND NOT (config->'sources') @> '[{"stepCode":"KOTAK_QUOTE_API_CALL","sourceType":"context"}]'::jsonb;