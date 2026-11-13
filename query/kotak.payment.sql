-- =====================================================================================
-- PAYU STEP 0  -  API ENGINE database (run on: api_engine)   RUN THIS FIRST
-- Makes the Kotak PROPOSAL response also return `extQuoteId` (Kotak's id, e.g. 295b00f6f13e4dcb93).
-- That value becomes the PayU txnid. Safe to re-run. Touches one new row for Kotak proposal only.
-- =====================================================================================
INSERT INTO field_mappings
  (id, field_id, i_registry_id, api_category_id, external_field_path, data_direction_id,
   transform_fn_id, is_external_only_field, mapping_config,
   is_array_mapping, array_depth, version, is_active, is_deleted,
   created_by, updated_by, created_at, updated_at)
VALUES
  (md5('kotak-prop-res-extQuoteId')::uuid::text, NULL,
   'bf55a922-22dc-5b90-af92-1065751d059a',            -- Kotak
   '9ba281ae-45e5-48b4-b93f-dd981461cf7d',            -- proposal category
   'extQuoteId',
   'f964791f-e795-41f2-8ca9-2635bd2b1c80',            -- response direction
   NULL, false,
   $j${"sourceType":"USER_INPUT","sourcePath":"extQuoteId"}$j$::jsonb,
   false, 0, '1.0', true, false, 'system', 'system', now(), now())
ON CONFLICT (id) DO UPDATE SET mapping_config = EXCLUDED.mapping_config,
  is_active = true, is_deleted = false, updated_at = now();

-- CHECK: expect 11 response rows (10 old + extQuoteId)
SELECT count(*) AS proposal_response_rows
FROM field_mappings
WHERE i_registry_id='bf55a922-22dc-5b90-af92-1065751d059a'
  AND api_category_id='9ba281ae-45e5-48b4-b93f-dd981461cf7d'
  AND data_direction_id='f964791f-e795-41f2-8ca9-2635bd2b1c80'
  AND is_active AND NOT is_deleted;

  -- =====================================================================================
-- PAYU STEP 2a  -  API ENGINE database  (run on:  api_engine)
-- Zurich Kotak 4-wheeler - PayU payment start (builds the hashed PayU form).
-- Safe to re-run (upserts). Touches only new KOTAK_PAYU_INIT rows; no other insurer is changed.
--
-- EDIT BEFORE RUNNING (search & replace, appears in the 4 response-mapping rows below):
--   key / salt      : an7rIU / 8MUr8LS7         (PayU test merchant 106955)
--   callbackUrl     : http://localhost:3001/api/v1/webhook/KOTAK/payment/callback   (your api-gateway port!)
-- NOTE: the formula 'buildKotakPayuForm' must be pasted into generation-type.resolver.ts first
--       (file: kotak-payu-formula.snippet.ts). Until then this SQL is inert.
-- =====================================================================================

-- 1) api_registry -------------------------------------------------------------------
INSERT INTO api_registry
  (id, i_registry_id, name, code, g_product_id, g_sub_product_id, variant_id, description, api_status_id,
   is_active, is_deleted, created_by, updated_by, created_at, updated_at)
VALUES
  ('8c465b15-3fb9-5174-9106-bab433f74573', 'bf55a922-22dc-5b90-af92-1065751d059a', 'Kotak PayU Payment Init', 'KOTAK_PAYU_INIT', '683ce302-7eae-404c-ae21-21059d07a283', NULL, NULL,
   'Kotak motor - PayU hosted checkout form (hash built in a response mapping)', 'a46a7b1c-e5b9-49ca-9832-08da7c80574b',
   true, false, 'system', 'system', now(), now())
ON CONFLICT (id) DO UPDATE SET name = EXCLUDED.name, code = EXCLUDED.code, description = EXCLUDED.description,
  is_active = true, is_deleted = false, updated_at = now();

-- 2) api_endpoints  (PayU has no "create payment" API; this call is only a harmless ping.
--    The real work (txnid, amount, SHA-512 hash, form HTML) is done by the response mappings in step 5.)
INSERT INTO api_endpoints
  (id, api_registry_id, environment_id, endpoint_url, protocol_id, auth_type_id, auth_config, timeout_ms,
   is_active, is_deleted, created_by, updated_by, created_at, updated_at)
VALUES
  ('8ad8ee9c-08a4-571f-8c26-1a1e5784f805', '8c465b15-3fb9-5174-9106-bab433f74573', '1f61604e-26d2-41ad-806f-41361b4f4cc5', 'https://test.payu.in/merchant/postservice.php?form=2', '8a63859b-d0d1-4ae9-a35a-8441cf5d3406', NULL, NULL,
   30000, true, false, 'system', 'system', now(), now())
ON CONFLICT (id) DO UPDATE SET endpoint_url = EXCLUDED.endpoint_url, is_active = true, is_deleted = false, updated_at = now();

-- 3) request schema (tiny: the ping body is only the merchant key, so no customer data leaves the system)
INSERT INTO schemas
  (id, name, g_product_id, g_sub_product_id, api_category_id, schema_type_id, version,
   json_schema, compatibility_mode_id, effective_from, effective_to,
   is_active, is_deleted, created_by, updated_by, created_at, updated_at)
VALUES
  ('bbf246e9-2bd8-5a67-a781-8dcef95e70d0', 'KOTAK_PAYU_INIT_REQ', '683ce302-7eae-404c-ae21-21059d07a283', NULL, '18bce86c-8fe9-4413-ac40-3fb55d7a60a4', '17af23e2-7c41-4cec-8457-5a4c3b991dbb', '1.0',
   $json${"type":"object","title":"KOTAK_PAYU_INIT_REQUEST","properties":{"key":{"type":"string"}}}$json$,
   NULL, now(), NULL, true, false, 'system', 'system', now(), now())
ON CONFLICT (id) DO UPDATE SET json_schema = EXCLUDED.json_schema, is_active = true, is_deleted = false, updated_at = now();

-- 4) api_operation
INSERT INTO api_operations
  (id, api_registry_id, api_endpoint_id, operation_code, api_category_id,
   protocol_id, http_method_id, path_template,
   request_schema_id, response_schema_id, headers_config, version,
   requires_encryption, is_active, is_deleted,
   created_by, updated_by, created_at, updated_at)
VALUES
  ('31c2e0e6-985a-5156-bcb6-bb8549379906', '8c465b15-3fb9-5174-9106-bab433f74573', '8ad8ee9c-08a4-571f-8c26-1a1e5784f805', 'KOTAK_PAYU_INIT', '18bce86c-8fe9-4413-ac40-3fb55d7a60a4', '8a63859b-d0d1-4ae9-a35a-8441cf5d3406', 'e7c274fe-8eaf-4e16-a6cf-7f5353749b3f', NULL,
   'bbf246e9-2bd8-5a67-a781-8dcef95e70d0', NULL, $j${"Content-Type": "application/json"}$j$::jsonb,
   '1.0', false, true, false, 'system', 'system', now(), now())
ON CONFLICT (id) DO UPDATE SET api_endpoint_id = EXCLUDED.api_endpoint_id, request_schema_id = EXCLUDED.request_schema_id,
  api_category_id = EXCLUDED.api_category_id, is_active = true, is_deleted = false, updated_at = now();

-- 5a) request mapping (1 row)
INSERT INTO field_mappings
  (id, field_id, i_registry_id, api_category_id, external_field_path, data_direction_id,
   transform_fn_id, is_external_only_field, mapping_config,
   is_array_mapping, array_depth, version, is_active, is_deleted,
   created_by, updated_by, created_at, updated_at)
VALUES
  ('1b305569-afd9-5368-ad0e-d922004ef926', NULL, 'bf55a922-22dc-5b90-af92-1065751d059a', '18bce86c-8fe9-4413-ac40-3fb55d7a60a4', 'key', '17af23e2-7c41-4cec-8457-5a4c3b991dbb', NULL, false,
   $j${
  "sourceType": "STATIC_VALUE",
  "value": "an7rIU"
}$j$::jsonb,
   false, 0, '1.0', true, false, 'system', 'system', now(), now())
ON CONFLICT (id) DO UPDATE SET external_field_path = EXCLUDED.external_field_path, mapping_config = EXCLUDED.mapping_config,
  data_direction_id = EXCLUDED.data_direction_id, api_category_id = EXCLUDED.api_category_id, is_active = true, is_deleted = false, updated_at = now();

-- 5b) response mappings (4 rows: form html, txnid x2, amount) - all use the same txnid per attempt
INSERT INTO field_mappings
  (id, field_id, i_registry_id, api_category_id, external_field_path, data_direction_id,
   transform_fn_id, is_external_only_field, mapping_config,
   is_array_mapping, array_depth, version, is_active, is_deleted,
   created_by, updated_by, created_at, updated_at)
VALUES
  ('ac5ad7a9-1891-5b3d-8aa4-d85db2737637', NULL, 'bf55a922-22dc-5b90-af92-1065751d059a', '18bce86c-8fe9-4413-ac40-3fb55d7a60a4', 'paymentFormHtml', 'f964791f-e795-41f2-8ca9-2635bd2b1c80', NULL, false,
   $j${
  "sourceType": "COMPUTED_FIELD",
  "formula": "buildKotakPayuForm",
  "returnType": "html",
  "key": "an7rIU",
  "salt": "8MUr8LS7",
  "paymentUrl": "https://test.payu.in/_payment",
  "callbackUrl": "http://localhost:3002/api/v1/webhook/KOTAK/payment/callback",
  "txnPrefix": "KTK",
  "fields": {
    "txnid": "txnid",
    "amount": "total_amount",
    "firstname": "firstName",
    "email": "Email",
    "phone": "mobileNo",
    "productinfo": "Kotak Motor Insurance"
  }
}$j$::jsonb,
   false, 0, '1.0', true, false, 'system', 'system', now(), now()),
  ('ae1fbd6f-e104-56b9-8116-f623bbb3c859', NULL, 'bf55a922-22dc-5b90-af92-1065751d059a', '18bce86c-8fe9-4413-ac40-3fb55d7a60a4', 'transactionId', 'f964791f-e795-41f2-8ca9-2635bd2b1c80', NULL, false,
   $j${
  "sourceType": "COMPUTED_FIELD",
  "formula": "buildKotakPayuForm",
  "returnType": "txnid",
  "key": "an7rIU",
  "salt": "8MUr8LS7",
  "paymentUrl": "https://test.payu.in/_payment",
  "callbackUrl": "http://localhost:3002/api/v1/webhook/KOTAK/payment/callback",
  "txnPrefix": "KTK",
  "fields": {
    "txnid": "txnid",
    "amount": "total_amount",
    "firstname": "firstName",
    "email": "Email",
    "phone": "mobileNo",
    "productinfo": "Kotak Motor Insurance"
  }
}$j$::jsonb,
   false, 0, '1.0', true, false, 'system', 'system', now(), now()),
  ('8e9ee822-41d0-57e9-8bd5-95f3f28c1986', NULL, 'bf55a922-22dc-5b90-af92-1065751d059a', '18bce86c-8fe9-4413-ac40-3fb55d7a60a4', 'Transaction_ID', 'f964791f-e795-41f2-8ca9-2635bd2b1c80', NULL, false,
   $j${
  "sourceType": "COMPUTED_FIELD",
  "formula": "buildKotakPayuForm",
  "returnType": "txnid",
  "key": "an7rIU",
  "salt": "8MUr8LS7",
  "paymentUrl": "https://test.payu.in/_payment",
  "callbackUrl": "http://localhost:3001/api/v1/webhook/KOTAK/payment/callback",
  "txnPrefix": "KTK",
  "fields": {
    "txnid": "txnid",
    "amount": "total_amount",
    "firstname": "firstName",
    "email": "Email",
    "phone": "mobileNo",
    "productinfo": "Kotak Motor Insurance"
  }
}$j$::jsonb,
   false, 0, '1.0', true, false, 'system', 'system', now(), now()),
  ('ae4adfc1-757a-5a6a-ac1c-f5321a041877', NULL, 'bf55a922-22dc-5b90-af92-1065751d059a', '18bce86c-8fe9-4413-ac40-3fb55d7a60a4', 'amount', 'f964791f-e795-41f2-8ca9-2635bd2b1c80', NULL, false,
   $j${
  "sourceType": "COMPUTED_FIELD",
  "formula": "buildKotakPayuForm",
  "returnType": "amount",
  "key": "an7rIU",
  "salt": "8MUr8LS7",
  "paymentUrl": "https://test.payu.in/_payment",
  "callbackUrl": "http://localhost:3001/api/v1/webhook/KOTAK/payment/callback",
  "txnPrefix": "KTK",
  "fields": {
    "txnid": "txnid",
    "amount": "total_amount",
    "firstname": "firstName",
    "email": "Email",
    "phone": "mobileNo",
    "productinfo": "Kotak Motor Insurance"
  }
}$j$::jsonb,
   false, 0, '1.0', true, false, 'system', 'system', now(), now())
ON CONFLICT (id) DO UPDATE SET external_field_path = EXCLUDED.external_field_path, mapping_config = EXCLUDED.mapping_config,
  data_direction_id = EXCLUDED.data_direction_id, api_category_id = EXCLUDED.api_category_id, is_active = true, is_deleted = false, updated_at = now();

-- 6) CHECK (expect: 1 operation; 1 request + 4 response mappings)
SELECT o.operation_code, o.is_active,
       (SELECT count(*) FROM field_mappings m WHERE m.i_registry_id = 'bf55a922-22dc-5b90-af92-1065751d059a' AND m.api_category_id = '18bce86c-8fe9-4413-ac40-3fb55d7a60a4'
          AND m.data_direction_id = '17af23e2-7c41-4cec-8457-5a4c3b991dbb' AND m.is_active AND NOT m.is_deleted) AS request_rows,
       (SELECT count(*) FROM field_mappings m WHERE m.i_registry_id = 'bf55a922-22dc-5b90-af92-1065751d059a' AND m.api_category_id = '18bce86c-8fe9-4413-ac40-3fb55d7a60a4'
          AND m.data_direction_id = 'f964791f-e795-41f2-8ca9-2635bd2b1c80' AND m.is_active AND NOT m.is_deleted) AS response_rows
FROM api_operations o WHERE o.id = '31c2e0e6-985a-5156-bcb6-bb8549379906';


-- =====================================================================================
-- PAYU STEP 2b  -  ORCHESTRATION database  (run on:  orchestration-svc)
-- Adds Kotak-only steps to MTOR_PYMT_WF:   30 PREP_KOTAK_PAYMENT_CTX -> 31 KOTAK_PAYU_INIT -> 32 STORE_KOTAK_PYMT_RECORD
-- Every insurer already has explicit rows in insurer_workflow_config for this workflow, and the orchestrator runs
-- only the steps listed for the insurer, so Chola / others do not run these steps.
-- Safe to re-run (upserts).
--
-- Run  payu_0_discover.sql  FIRST. If your Kotak proposal step is not called KOTAK_PROPOSAL (workflow MTOR_PROPOSAL_WF),
-- run query U1 at the bottom of this file after the inserts.
-- =====================================================================================

-- 1) workflow steps
INSERT INTO workflow_steps
  (id, workflow_dictionary_id, step_code, step_name, step_type_id, step_order, is_parallel, is_optional, config,
   is_active, is_deleted, created_by, updated_by, created_at, updated_at)
VALUES
  ('66225fbf-cd60-525e-8aca-eddff6cc4991', 'ed99cd5e-a0fd-4146-9a4a-7da7f03ece44', 'PREP_KOTAK_PAYMENT_CTX', 'Prepare Kotak Payment Context', 'ccacccb0-7bb8-4f2e-8c84-e88dc43955f2', 30, false, false,
   $j${
  "sources": [
    {
      "stepCode": "KOTAK_PROPOSAL",
      "mandatory": true,
      "sourceType": "output",
      "workflowCode": "MTOR_PROPOSAL_WF"
    },
    {
      "stepCode": "KOTAK_PROPOSAL",
      "mandatory": true,
      "sourceType": "input",
      "workflowCode": "MTOR_PROPOSAL_WF"
    }
  ],
  "mappings": [
    {
      "from": "premium.totalPremium",
      "to": "total_amount"
    },
    {
      "from": "premium.totalPremium",
      "to": "premium"
    },
    {
      "from": "extQuoteId",
      "to": "txnid"
    },
    {
      "from": "firstName",
      "to": "firstName"
    },
    {
      "from": "Email",
      "to": "Email"
    },
    {
      "from": "mobileNo",
      "to": "mobileNo"
    }
  ],
  "mandatory": true
}$j$::jsonb,
   true, false, 'system', 'system', now(), now()),
  ('fed6745a-c831-5699-9d3b-132ec48cfb6a', 'ed99cd5e-a0fd-4146-9a4a-7da7f03ece44', 'KOTAK_PAYU_INIT', 'Kotak PayU Payment Form', '9a1b2c44-4d11-4b0b-a111-3eab90102021', 31, false, false,
   $j${}$j$::jsonb,
   true, false, 'system', 'system', now(), now()),
  ('a9089b2b-5a6e-5cb9-8199-e448493c0c4b', 'ed99cd5e-a0fd-4146-9a4a-7da7f03ece44', 'STORE_KOTAK_PYMT_RECORD', 'Store Kotak Payment Record', 'd3a0fbc1-7a22-44e2-8f33-0a9b7c301041', 32, false, false,
   $j${"defaultGateway": "EXTERNAL"}$j$::jsonb,
   true, false, 'system', 'system', now(), now())
ON CONFLICT (id) DO UPDATE SET step_name = EXCLUDED.step_name, step_order = EXCLUDED.step_order, config = EXCLUDED.config,
  is_active = true, is_deleted = false, updated_at = now();

-- 2) bind the API step to the operation
INSERT INTO workflow_bindings
  (id, workflow_step_id, binding_type_id, binding_id, environment_id,
   is_active, is_deleted, created_by, updated_by, created_at, updated_at)
VALUES
  ('84f4179e-242e-55ea-b573-617a70919c37', 'fed6745a-c831-5699-9d3b-132ec48cfb6a', 'a1c9b001-1f55-4f12-9a21-5aef10204041', '31c2e0e6-985a-5156-bcb6-bb8549379906', '18bbb0bb-828f-4bed-9d3e-cf9d1fb4d8bd', true, false, 'system', 'system', now(), now())
ON CONFLICT (id) DO UPDATE SET binding_id = EXCLUDED.binding_id, is_active = true, is_deleted = false, updated_at = now();

-- 3) tie the three steps to Kotak
INSERT INTO insurer_workflow_config
  (id, i_registry_id, workflow_id, workflow_step_id, is_active, is_deleted, created_by, updated_by, created_at, updated_at)
VALUES
  ('eb00bbd6-a586-599e-84d3-49c6ad7b00a6',  'bf55a922-22dc-5b90-af92-1065751d059a', 'ed99cd5e-a0fd-4146-9a4a-7da7f03ece44', '66225fbf-cd60-525e-8aca-eddff6cc4991',  true, false, 'system', 'system', now(), now()),
  ('fb943452-a75b-5f67-94de-3ed342952490',  'bf55a922-22dc-5b90-af92-1065751d059a', 'ed99cd5e-a0fd-4146-9a4a-7da7f03ece44', 'fed6745a-c831-5699-9d3b-132ec48cfb6a',  true, false, 'system', 'system', now(), now()),
  ('30af7b2f-9359-5aee-bfc5-bd7b4f9cb0ca', 'bf55a922-22dc-5b90-af92-1065751d059a', 'ed99cd5e-a0fd-4146-9a4a-7da7f03ece44', 'a9089b2b-5a6e-5cb9-8199-e448493c0c4b', true, false, 'system', 'system', now(), now())
ON CONFLICT (id) DO UPDATE SET workflow_step_id = EXCLUDED.workflow_step_id, is_active = true, is_deleted = false, updated_at = now();

-- 4) CHECK (expect 3 rows in order 30,31,32; INIT has a binding; all tied_to_kotak = true)
SELECT s.step_order, s.step_code, (b.binding_id IS NOT NULL) AS has_binding,
       c.i_registry_id = 'bf55a922-22dc-5b90-af92-1065751d059a' AS tied_to_kotak
FROM workflow_steps s
JOIN insurer_workflow_config c ON c.workflow_step_id = s.id
LEFT JOIN workflow_bindings b ON b.workflow_step_id = s.id
WHERE s.workflow_dictionary_id = 'ed99cd5e-a0fd-4146-9a4a-7da7f03ece44' AND s.step_code LIKE '%KOTAK%'
ORDER BY s.step_order;

-- 5) SAFETY CHECK (expect 0 rows): insurers with NO config row for this workflow would run ALL its steps
--    (including the Kotak ones). Anything listed here needs a config row for its own steps.
SELECT ir.id AS insurer_registry_id
FROM (SELECT DISTINCT i_registry_id AS id FROM insurer_workflow_config WHERE is_deleted = false) ir
WHERE ir.id <> 'bf55a922-22dc-5b90-af92-1065751d059a'
  AND NOT EXISTS (SELECT 1 FROM insurer_workflow_config c
                   WHERE c.i_registry_id = ir.id AND c.workflow_id = 'ed99cd5e-a0fd-4146-9a4a-7da7f03ece44' AND c.is_deleted = false)
  AND EXISTS (SELECT 1 FROM insurer_workflow_config c2 WHERE c2.i_registry_id = ir.id AND c2.is_deleted = false);

-- =====================================================================================
-- U1 (UPDATE) - only if your Kotak proposal step is NOT called KOTAK_PROPOSAL / workflow MTOR_PROPOSAL_WF.
-- Replace the two values in the first line, then run.
-- =====================================================================================
-- UPDATE workflow_steps
--    SET config = jsonb_set(config, '{sources,0}',
--        jsonb_build_object('stepCode','<<YOUR_PROPOSAL_STEP_CODE>>','mandatory',true,'sourceType','output','workflowCode','<<YOUR_PROPOSAL_WORKFLOW_CODE>>')),
--        updated_at = now()
--  WHERE id = '66225fbf-cd60-525e-8aca-eddff6cc4991';

-- =====================================================================================
-- U2 (UPDATE) - only if the amount path in your proposal output is not premium.totalPremium
-- =====================================================================================
-- UPDATE workflow_steps
--    SET config = replace(config::text, 'premium.totalPremium', '<<YOUR_PREMIUM_PATH>>')::jsonb, updated_at = now()
--  WHERE id = '66225fbf-cd60-525e-8aca-eddff6cc4991';


UPDATE workflow_steps
SET config = jsonb_set(config, '{mappings}', $j$[
  {"from":"premium.totalPremium","to":"total_amount"},
  {"from":"premium.totalPremium","to":"premium"},
  {"from":"extQuoteId","to":"txnid"},
  {"from":"firstName","to":"firstName"},
  {"from":"policyHolder.firstName","to":"firstName"},
  {"from":"policyHolder.lastName","to":"lastName"},
  {"from":"Email","to":"Email"},
  {"from":"policyHolder.emailId","to":"Email"},
  {"from":"mobileNo","to":"mobileNo"},
  {"from":"policyHolder.phone.mobile","to":"mobileNo"}
]$j$::jsonb),
    updated_at = now()
WHERE id = md5('wf_step:PREP_KOTAK_PAYMENT_CTX')::uuid::text;

-- check: expect 1 row, mappings count 10
SELECT step_code, jsonb_array_length(config->'mappings') AS mappings
FROM workflow_steps
WHERE id = md5('wf_step:PREP_KOTAK_PAYMENT_CTX')::uuid::text;

UPDATE field_mappings
SET mapping_config = jsonb_set(mapping_config, '{fields,lastname}', '"lastName"'::jsonb),
    updated_at = now()
WHERE id IN (
  md5('kotak-payu-res-paymentFormHtml')::uuid::text,
  md5('kotak-payu-res-transactionId')::uuid::text,
  md5('kotak-payu-res-Transaction_ID')::uuid::text,
  md5('kotak-payu-res-amount')::uuid::text
);

-- check: expect 4 rows, all with lastname = lastName
SELECT external_field_path, mapping_config->'fields'->>'lastname' AS lastname
FROM field_mappings
WHERE id IN (
  md5('kotak-payu-res-paymentFormHtml')::uuid::text,
  md5('kotak-payu-res-transactionId')::uuid::text,
  md5('kotak-payu-res-Transaction_ID')::uuid::text,
  md5('kotak-payu-res-amount')::uuid::text
);

UPDATE field_mappings
SET mapping_config = jsonb_set(
      jsonb_set(mapping_config, '{successUrl}', '"http://localhost:3002/en/insurelogist/payment-success"'::jsonb),
      '{failureUrl}', '"http://localhost:3002/en/insurelogist/payment-failed"'::jsonb),
    updated_at = now()
WHERE id IN (
  md5('kotak-payu-res-paymentFormHtml')::uuid::text,
  md5('kotak-payu-res-transactionId')::uuid::text,
  md5('kotak-payu-res-Transaction_ID')::uuid::text,
  md5('kotak-payu-res-amount')::uuid::text
);