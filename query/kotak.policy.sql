-- =====================================================================================
-- KOTAK POLICY ISSUE (step 1)  -  run on the API ENGINE database (api_engine). Safe to re-run.
-- =====================================================================================
BEGIN;

-- 1) registry
INSERT INTO api_registry
  (id, i_registry_id, name, code, g_product_id, g_sub_product_id, variant_id, description, api_status_id,
   is_active, is_deleted, created_by, updated_by, created_at, updated_at)
VALUES
  (md5('api_registry:KOTAK_POLICY_ISSUE')::uuid::text, 'bf55a922-22dc-5b90-af92-1065751d059a', 'Kotak Motor Policy Issue', 'KOTAK_POLICY_ISSUE',
   '683ce302-7eae-404c-ae21-21059d07a283', NULL, NULL, 'Kotak four-wheeler policy issuance (after payment)',
   'a46a7b1c-e5b9-49ca-9832-08da7c80574b', true, false, 'system', 'system', now(), now())
ON CONFLICT (id) DO UPDATE SET name = EXCLUDED.name, description = EXCLUDED.description, is_active = true, is_deleted = false, updated_at = now();

-- 2) endpoint (OAuth2 auth_config copied from the Kotak quote endpoint)
INSERT INTO api_endpoints
  (id, api_registry_id, environment_id, endpoint_url, protocol_id, auth_type_id, auth_config, timeout_ms,
   is_active, is_deleted, created_by, updated_by, created_at, updated_at)
SELECT md5('api_endpoint:KOTAK_POLICY_ISSUE')::uuid::text, md5('api_registry:KOTAK_POLICY_ISSUE')::uuid::text,
       e.environment_id, 'https://api.edge-nonprod.zurichkotak.com/zin/apdn/e/partner/uat/api/in/motor/four-wheeler/policy',
       e.protocol_id, e.auth_type_id, e.auth_config, 30000, true, false, 'system', 'system', now(), now()
  FROM api_endpoints e WHERE e.id = '7cceb9fd-411a-5fb7-856b-df2ad90fa10c'
ON CONFLICT (id) DO UPDATE SET endpoint_url = EXCLUDED.endpoint_url, auth_type_id = EXCLUDED.auth_type_id,
  auth_config = EXCLUDED.auth_config, is_active = true, is_deleted = false, updated_at = now();

-- 3) request schema
INSERT INTO schemas
  (id, name, g_product_id, g_sub_product_id, api_category_id, schema_type_id, version,
   json_schema, compatibility_mode_id, effective_from, effective_to,
   is_active, is_deleted, created_by, updated_by, created_at, updated_at)
VALUES
  (md5('schema:KOTAK_POLICY_ISSUE_REQ')::uuid::text, 'KOTAK_POLICY_ISSUE_REQ', '683ce302-7eae-404c-ae21-21059d07a283', NULL,
   'f610044f-82b0-45c7-a444-2ff15c390660', '17af23e2-7c41-4cec-8457-5a4c3b991dbb', '1.0',
   $json${"type": "object", "title": "KOTAK_POLICY_ISSUE_REQUEST", "required": ["offerId", "quoteNumber", "agents", "plan", "payment"], "properties": {"offerId": {"type": "string"}, "quoteNumber": {"type": "string"}, "agents": {"type": "array", "items": {"type": "object", "properties": {"agentNumber": {"type": "string"}}}}, "plan": {"type": "object", "properties": {"payablePremium": {"type": "number"}}}, "payment": {"type": "object", "properties": {"paymentMethod": {"type": "number"}, "vPaymentModeCode": {"type": "string"}, "paymentAddInfo": {"type": "object", "properties": {"cdAccountNumber": {"type": "string"}}}, "transaction": {"type": "object", "properties": {"transactionId": {"type": "string"}, "transactionDate": {"type": "string"}}}}}}}$json$,
   NULL, now(), NULL, true, false, 'system', 'system', now(), now())
ON CONFLICT (id) DO UPDATE SET json_schema = EXCLUDED.json_schema, is_active = true, is_deleted = false, updated_at = now();

-- 4) operation (headers copied from the Kotak quote operation, then the agent / partner number is set to 3224530000)
INSERT INTO api_operations
  (id, api_registry_id, api_endpoint_id, operation_code, api_category_id,
   protocol_id, http_method_id, path_template, request_schema_id, response_schema_id,
   headers_config, version, requires_encryption, is_active, is_deleted,
   created_by, updated_by, created_at, updated_at)
SELECT md5('api_operation:KOTAK_POLICY_ISSUE')::uuid::text, md5('api_registry:KOTAK_POLICY_ISSUE')::uuid::text,
       md5('api_endpoint:KOTAK_POLICY_ISSUE')::uuid::text, 'KOTAK_POLICY_ISSUE', 'f610044f-82b0-45c7-a444-2ff15c390660',
       o.protocol_id, o.http_method_id, NULL, md5('schema:KOTAK_POLICY_ISSUE_REQ')::uuid::text, NULL,
       jsonb_set(jsonb_set(o.headers_config, '{partnerCode}', '"3224530000"'), '{agentNumber}', '"3224530000"'),
       '1.0', false, true, false, 'system', 'system', now(), now()
  FROM api_operations o WHERE o.id = '38a41e48-a489-5a79-bfa5-e729570f4e1b'
ON CONFLICT (id) DO UPDATE SET api_endpoint_id = EXCLUDED.api_endpoint_id, request_schema_id = EXCLUDED.request_schema_id,
  headers_config = EXCLUDED.headers_config, api_category_id = EXCLUDED.api_category_id, is_active = true, is_deleted = false, updated_at = now();

-- 5) request mappings (9)
INSERT INTO field_mappings
  (id, field_id, i_registry_id, api_category_id, external_field_path, data_direction_id,
   transform_fn_id, is_external_only_field, mapping_config,
   is_array_mapping, array_depth, version, is_active, is_deleted,
   created_by, updated_by, created_at, updated_at)
VALUES
  (md5('kotak-pol-req-offerId')::uuid::text, NULL, 'bf55a922-22dc-5b90-af92-1065751d059a', 'f610044f-82b0-45c7-a444-2ff15c390660', 'offerId', '17af23e2-7c41-4cec-8457-5a4c3b991dbb', NULL, false,
   $j${"sourceType": "USER_INPUT", "sourcePath": "offerId"}$j$::jsonb,
   false, 0, '1.0', true, false, 'system', 'system', now(), now()),
  (md5('kotak-pol-req-quoteNumber')::uuid::text, NULL, 'bf55a922-22dc-5b90-af92-1065751d059a', 'f610044f-82b0-45c7-a444-2ff15c390660', 'quoteNumber', '17af23e2-7c41-4cec-8457-5a4c3b991dbb', NULL, false,
   $j${"sourceType": "URL_TEMPLATE", "template": "{v}", "params": {"v": "quoteId"}}$j$::jsonb,
   false, 0, '1.0', true, false, 'system', 'system', now(), now()),
  (md5('kotak-pol-req-agents[0].agentNumber')::uuid::text, NULL, 'bf55a922-22dc-5b90-af92-1065751d059a', 'f610044f-82b0-45c7-a444-2ff15c390660', 'agents[0].agentNumber', '17af23e2-7c41-4cec-8457-5a4c3b991dbb', NULL, false,
   $j${"sourceType": "STATIC_VALUE", "value": "3224530000"}$j$::jsonb,
   false, 0, '1.0', true, false, 'system', 'system', now(), now()),
  (md5('kotak-pol-req-plan.payablePremium')::uuid::text, NULL, 'bf55a922-22dc-5b90-af92-1065751d059a', 'f610044f-82b0-45c7-a444-2ff15c390660', 'plan.payablePremium', '17af23e2-7c41-4cec-8457-5a4c3b991dbb', NULL, false,
   $j${"sourceType": "USER_INPUT", "sourcePath": "total_amount", "transformFn": {"type": "currency_to_number", "decimals": 0}}$j$::jsonb,
   false, 0, '1.0', true, false, 'system', 'system', now(), now()),
  (md5('kotak-pol-req-payment.paymentMethod')::uuid::text, NULL, 'bf55a922-22dc-5b90-af92-1065751d059a', 'f610044f-82b0-45c7-a444-2ff15c390660', 'payment.paymentMethod', '17af23e2-7c41-4cec-8457-5a4c3b991dbb', NULL, false,
   $j${"sourceType": "STATIC_VALUE", "value": 31}$j$::jsonb,
   false, 0, '1.0', true, false, 'system', 'system', now(), now()),
  (md5('kotak-pol-req-payment.vPaymentModeCode')::uuid::text, NULL, 'bf55a922-22dc-5b90-af92-1065751d059a', 'f610044f-82b0-45c7-a444-2ff15c390660', 'payment.vPaymentModeCode', '17af23e2-7c41-4cec-8457-5a4c3b991dbb', NULL, false,
   $j${"sourceType": "STATIC_VALUE", "value": "PA"}$j$::jsonb,
   false, 0, '1.0', true, false, 'system', 'system', now(), now()),
  (md5('kotak-pol-req-payment.paymentAddInfo.cdAccountNumber')::uuid::text, NULL, 'bf55a922-22dc-5b90-af92-1065751d059a', 'f610044f-82b0-45c7-a444-2ff15c390660', 'payment.paymentAddInfo.cdAccountNumber', '17af23e2-7c41-4cec-8457-5a4c3b991dbb', NULL, false,
   $j${"sourceType": "STATIC_VALUE", "value": ""}$j$::jsonb,
   false, 0, '1.0', true, false, 'system', 'system', now(), now()),
  (md5('kotak-pol-req-payment.transaction.transactionId')::uuid::text, NULL, 'bf55a922-22dc-5b90-af92-1065751d059a', 'f610044f-82b0-45c7-a444-2ff15c390660', 'payment.transaction.transactionId', '17af23e2-7c41-4cec-8457-5a4c3b991dbb', NULL, false,
   $j${"sourceType": "URL_TEMPLATE", "template": "{v}", "params": {"v": "Transaction_ID"}}$j$::jsonb,
   false, 0, '1.0', true, false, 'system', 'system', now(), now()),
  (md5('kotak-pol-req-payment.transaction.transactionDate')::uuid::text, NULL, 'bf55a922-22dc-5b90-af92-1065751d059a', 'f610044f-82b0-45c7-a444-2ff15c390660', 'payment.transaction.transactionDate', '17af23e2-7c41-4cec-8457-5a4c3b991dbb', NULL, false,
   $j${"sourceType": "COMPUTED_FIELD", "formula": "todayDate", "format": "YYYY-MM-DD"}$j$::jsonb,
   false, 0, '1.0', true, false, 'system', 'system', now(), now())
ON CONFLICT (id) DO UPDATE SET external_field_path = EXCLUDED.external_field_path, mapping_config = EXCLUDED.mapping_config,
  data_direction_id = EXCLUDED.data_direction_id, api_category_id = EXCLUDED.api_category_id, is_active = true, is_deleted = false, updated_at = now();

-- 6) response mappings (8)
INSERT INTO field_mappings
  (id, field_id, i_registry_id, api_category_id, external_field_path, data_direction_id,
   transform_fn_id, is_external_only_field, mapping_config,
   is_array_mapping, array_depth, version, is_active, is_deleted,
   created_by, updated_by, created_at, updated_at)
VALUES
  (md5('kotak-pol-res-policyNumber')::uuid::text, NULL, 'bf55a922-22dc-5b90-af92-1065751d059a', 'f610044f-82b0-45c7-a444-2ff15c390660', 'policyNumber', 'f964791f-e795-41f2-8ca9-2635bd2b1c80', NULL, false,
   $j${"sourceType": "USER_INPUT", "sourcePath": "policyNumber", "omitIfEmpty": true}$j$::jsonb,
   false, 0, '1.0', true, false, 'system', 'system', now(), now()),
  (md5('kotak-pol-res-policyNo')::uuid::text, NULL, 'bf55a922-22dc-5b90-af92-1065751d059a', 'f610044f-82b0-45c7-a444-2ff15c390660', 'policyNo', 'f964791f-e795-41f2-8ca9-2635bd2b1c80', NULL, false,
   $j${"sourceType": "USER_INPUT", "sourcePath": "policyNumber", "omitIfEmpty": true}$j$::jsonb,
   false, 0, '1.0', true, false, 'system', 'system', now(), now()),
  (md5('kotak-pol-res-policyDetails.policyStartDate')::uuid::text, NULL, 'bf55a922-22dc-5b90-af92-1065751d059a', 'f610044f-82b0-45c7-a444-2ff15c390660', 'policyDetails.policyStartDate', 'f964791f-e795-41f2-8ca9-2635bd2b1c80', NULL, false,
   $j${"sourceType": "USER_INPUT", "sourcePath": "effectiveDate", "omitIfEmpty": true}$j$::jsonb,
   false, 0, '1.0', true, false, 'system', 'system', now(), now()),
  (md5('kotak-pol-res-policyDetails.policyEndDate')::uuid::text, NULL, 'bf55a922-22dc-5b90-af92-1065751d059a', 'f610044f-82b0-45c7-a444-2ff15c390660', 'policyDetails.policyEndDate', 'f964791f-e795-41f2-8ca9-2635bd2b1c80', NULL, false,
   $j${"sourceType": "USER_INPUT", "sourcePath": "expiryDate", "omitIfEmpty": true}$j$::jsonb,
   false, 0, '1.0', true, false, 'system', 'system', now(), now()),
  (md5('kotak-pol-res-policyHolderName')::uuid::text, NULL, 'bf55a922-22dc-5b90-af92-1065751d059a', 'f610044f-82b0-45c7-a444-2ff15c390660', 'policyHolderName', 'f964791f-e795-41f2-8ca9-2635bd2b1c80', NULL, false,
   $j${"sourceType": "USER_INPUT", "sourcePath": "policyHolder.fullName", "omitIfEmpty": true, "transformFn": {"type": "regex_replace", "pattern": "\\s+", "replacement": " "}}$j$::jsonb,
   false, 0, '1.0', true, false, 'system', 'system', now(), now()),
  (md5('kotak-pol-res-premium.totalPremium')::uuid::text, NULL, 'bf55a922-22dc-5b90-af92-1065751d059a', 'f610044f-82b0-45c7-a444-2ff15c390660', 'premium.totalPremium', 'f964791f-e795-41f2-8ca9-2635bd2b1c80', NULL, false,
   $j${"sourceType": "USER_INPUT", "sourcePath": "plan.payablePremium", "omitIfEmpty": true}$j$::jsonb,
   false, 0, '1.0', true, false, 'system', 'system', now(), now()),
  (md5('kotak-pol-res-Status')::uuid::text, NULL, 'bf55a922-22dc-5b90-af92-1065751d059a', 'f610044f-82b0-45c7-a444-2ff15c390660', 'Status', 'f964791f-e795-41f2-8ca9-2635bd2b1c80', NULL, false,
   $j${"sourceType": "CONDITIONAL_LOGIC", "conditions": [{"when": "EXISTS", "field": "vErrorMessage", "then": "Fail"}, {"when": "EXISTS", "field": "error", "then": "Fail"}, {"when": "EXISTS", "field": "message", "then": "Fail"}, {"when": "NOT_EXISTS", "field": "policyNumber", "then": "Fail"}, {"when": "DEFAULT", "then": "Success"}]}$j$::jsonb,
   false, 0, '1.0', true, false, 'system', 'system', now(), now()),
  (md5('kotak-pol-res-ErrorMessage')::uuid::text, NULL, 'bf55a922-22dc-5b90-af92-1065751d059a', 'f610044f-82b0-45c7-a444-2ff15c390660', 'ErrorMessage', 'f964791f-e795-41f2-8ca9-2635bd2b1c80', NULL, false,
   $j${"sourceType": "CONDITIONAL_LOGIC", "conditions": [{"when": "EXISTS", "field": "vErrorMessage", "then": {"sourceType": "USER_INPUT", "sourcePath": "vErrorMessage"}}, {"when": "EXISTS", "field": "error", "then": {"sourceType": "USER_INPUT", "sourcePath": "error"}}, {"when": "EXISTS", "field": "message", "then": {"sourceType": "USER_INPUT", "sourcePath": "message"}}, {"when": "NOT_EXISTS", "field": "policyNumber", "then": "Kotak could not issue the policy. Please try again."}, {"when": "DEFAULT", "then": ""}]}$j$::jsonb,
   false, 0, '1.0', true, false, 'system', 'system', now(), now())
ON CONFLICT (id) DO UPDATE SET external_field_path = EXCLUDED.external_field_path, mapping_config = EXCLUDED.mapping_config,
  data_direction_id = EXCLUDED.data_direction_id, api_category_id = EXCLUDED.api_category_id, is_active = true, is_deleted = false, updated_at = now();

-- 7) CHECK: expect 1 operation, request 9, response 8 (rows of the Kotak insurer in this category)
SELECT o.operation_code, o.headers_config->>'agentNumber' AS agent_header,
  (SELECT count(*) FROM field_mappings m WHERE m.id::text IN (SELECT md5('kotak-pol-req-' || x)::uuid::text FROM unnest(ARRAY['offerId','quoteNumber','agents[0].agentNumber','plan.payablePremium','payment.paymentMethod','payment.vPaymentModeCode','payment.paymentAddInfo.cdAccountNumber','payment.transaction.transactionId','payment.transaction.transactionDate']) x) AND m.is_active AND NOT m.is_deleted) AS request_rows,
  (SELECT count(*) FROM field_mappings m WHERE m.id::text IN (SELECT md5('kotak-pol-res-' || x)::uuid::text FROM unnest(ARRAY['policyNumber','policyNo','policyDetails.policyStartDate','policyDetails.policyEndDate','policyHolderName','premium.totalPremium','Status','ErrorMessage']) x) AND m.is_active AND NOT m.is_deleted) AS response_rows
FROM api_operations o WHERE o.id = md5('api_operation:KOTAK_POLICY_ISSUE')::uuid::text;

COMMIT;

-- =====================================================================================
-- KOTAK POLICY ISSUE (step 2)  -  run on the ORCHESTRATION database. Safe to re-run.
-- Adds to the policy workflow (59638b80-d35d-4a3e-beea-82981aacff0a):  30 PREP_KOTAK_POLICY_CTX -> 31 KOTAK_POLICY_ISSUE   (Kotak only)
-- =====================================================================================
BEGIN;

INSERT INTO workflow_steps
  (id, workflow_dictionary_id, step_code, step_name, step_type_id, step_order, is_parallel, is_optional, config,
   is_active, is_deleted, created_by, updated_by, created_at, updated_at)
VALUES
  (md5('wf_step:PREP_KOTAK_POLICY_CTX')::uuid::text, '59638b80-d35d-4a3e-beea-82981aacff0a', 'PREP_KOTAK_POLICY_CTX', 'Prepare Kotak Policy Context',
   'ccacccb0-7bb8-4f2e-8c84-e88dc43955f2', 30, false, false,
   $j${"sources": [{"stepCode": "KOTAK_PROPOSAL", "mandatory": true, "sourceType": "output", "workflowCode": "MTOR_PROPOSAL_WF"}], "mappings": [{"from": "quoteNumber", "to": "offerId"}, {"from": "proposalId", "to": "quoteId"}, {"from": "premium.totalPremium", "to": "total_amount"}, {"from": "extQuoteId", "to": "Transaction_ID"}], "mandatory": true}$j$::jsonb, true, false, 'system', 'system', now(), now()),
  (md5('wf_step:KOTAK_POLICY_ISSUE')::uuid::text, '59638b80-d35d-4a3e-beea-82981aacff0a', 'KOTAK_POLICY_ISSUE', 'Kotak Policy Issue',
   '9a1b2c44-4d11-4b0b-a111-3eab90102021', 31, false, false,
   $j${"instanceKeyPath": "policyNumber"}$j$::jsonb, true, false, 'system', 'system', now(), now())
ON CONFLICT (id) DO UPDATE SET step_name = EXCLUDED.step_name, step_order = EXCLUDED.step_order, config = EXCLUDED.config,
  is_active = true, is_deleted = false, updated_at = now();

INSERT INTO workflow_bindings
  (id, workflow_step_id, binding_type_id, binding_id, environment_id,
   is_active, is_deleted, created_by, updated_by, created_at, updated_at)
VALUES
  (md5('wf_binding:KOTAK_POLICY_ISSUE')::uuid::text, md5('wf_step:KOTAK_POLICY_ISSUE')::uuid::text,
   'a1c9b001-1f55-4f12-9a21-5aef10204041', md5('api_operation:KOTAK_POLICY_ISSUE')::uuid::text,
   '18bbb0bb-828f-4bed-9d3e-cf9d1fb4d8bd', true, false, 'system', 'system', now(), now())
ON CONFLICT (id) DO UPDATE SET binding_id = EXCLUDED.binding_id, is_active = true, is_deleted = false, updated_at = now();

INSERT INTO insurer_workflow_config
  (id, i_registry_id, workflow_id, workflow_step_id, is_active, is_deleted, created_by, updated_by, created_at, updated_at)
VALUES
  (md5('iwc:PREP_KOTAK_POLICY_CTX')::uuid::text, 'bf55a922-22dc-5b90-af92-1065751d059a', '59638b80-d35d-4a3e-beea-82981aacff0a', md5('wf_step:PREP_KOTAK_POLICY_CTX')::uuid::text, true, false, 'system', 'system', now(), now()),
  (md5('iwc:KOTAK_POLICY_ISSUE')::uuid::text, 'bf55a922-22dc-5b90-af92-1065751d059a', '59638b80-d35d-4a3e-beea-82981aacff0a', md5('wf_step:KOTAK_POLICY_ISSUE')::uuid::text, true, false, 'system', 'system', now(), now())
ON CONFLICT (id) DO UPDATE SET workflow_step_id = EXCLUDED.workflow_step_id, is_active = true, is_deleted = false, updated_at = now();

-- CHECK: expect 2 rows (30, 31), KOTAK_POLICY_ISSUE has a binding
SELECT s.step_order, s.step_code, (b.binding_id IS NOT NULL) AS has_binding
FROM insurer_workflow_config c
JOIN workflow_steps s ON s.id = c.workflow_step_id
LEFT JOIN workflow_bindings b ON b.workflow_step_id = s.id
WHERE c.i_registry_id = 'bf55a922-22dc-5b90-af92-1065751d059a' AND c.workflow_id = '59638b80-d35d-4a3e-beea-82981aacff0a' AND c.is_active AND NOT c.is_deleted
ORDER BY s.step_order;

-- SAFETY (expect 0 rows): other insurers that use this workflow but have NO config row would also run the Kotak steps
SELECT DISTINCT ir.id AS insurer_registry_id
FROM (SELECT DISTINCT i_registry_id AS id FROM insurer_workflow_config WHERE is_deleted = false) ir
WHERE ir.id <> 'bf55a922-22dc-5b90-af92-1065751d059a'
  AND NOT EXISTS (SELECT 1 FROM insurer_workflow_config c WHERE c.i_registry_id = ir.id AND c.workflow_id = '59638b80-d35d-4a3e-beea-82981aacff0a' AND c.is_deleted = false);

COMMIT;


-- =====================================================================================
-- KOTAK POLICY ISSUE + POLICY DOWNLOAD (step 1)  -  run on the API ENGINE database (api_engine). Safe to re-run
-- (it also updates the issuance rows you already ran: shared rows are now sent only for the issuance call).
-- =====================================================================================
BEGIN;

-- 1) registry
INSERT INTO api_registry
  (id, i_registry_id, name, code, g_product_id, g_sub_product_id, variant_id, description, api_status_id,
   is_active, is_deleted, created_by, updated_by, created_at, updated_at)
VALUES
  (md5('api_registry:KOTAK_POLICY_ISSUE')::uuid::text, 'bf55a922-22dc-5b90-af92-1065751d059a', 'Kotak Motor Policy Issue', 'KOTAK_POLICY_ISSUE',
   '683ce302-7eae-404c-ae21-21059d07a283', NULL, NULL, 'Kotak four-wheeler policy issuance (after payment)',
   'a46a7b1c-e5b9-49ca-9832-08da7c80574b', true, false, 'system', 'system', now(), now())
ON CONFLICT (id) DO UPDATE SET name = EXCLUDED.name, description = EXCLUDED.description, is_active = true, is_deleted = false, updated_at = now();

-- 2) endpoint (OAuth2 auth_config copied from the Kotak quote endpoint)
INSERT INTO api_endpoints
  (id, api_registry_id, environment_id, endpoint_url, protocol_id, auth_type_id, auth_config, timeout_ms,
   is_active, is_deleted, created_by, updated_by, created_at, updated_at)
SELECT md5('api_endpoint:KOTAK_POLICY_ISSUE')::uuid::text, md5('api_registry:KOTAK_POLICY_ISSUE')::uuid::text,
       e.environment_id, 'https://api.edge-nonprod.zurichkotak.com/zin/apdn/e/partner/uat/api/in/motor/four-wheeler/policy',
       e.protocol_id, e.auth_type_id, e.auth_config, 30000, true, false, 'system', 'system', now(), now()
  FROM api_endpoints e WHERE e.id = '7cceb9fd-411a-5fb7-856b-df2ad90fa10c'
ON CONFLICT (id) DO UPDATE SET endpoint_url = EXCLUDED.endpoint_url, auth_type_id = EXCLUDED.auth_type_id,
  auth_config = EXCLUDED.auth_config, is_active = true, is_deleted = false, updated_at = now();

-- 3) request schema
INSERT INTO schemas
  (id, name, g_product_id, g_sub_product_id, api_category_id, schema_type_id, version,
   json_schema, compatibility_mode_id, effective_from, effective_to,
   is_active, is_deleted, created_by, updated_by, created_at, updated_at)
VALUES
  (md5('schema:KOTAK_POLICY_ISSUE_REQ')::uuid::text, 'KOTAK_POLICY_ISSUE_REQ', '683ce302-7eae-404c-ae21-21059d07a283', NULL,
   'f610044f-82b0-45c7-a444-2ff15c390660', '17af23e2-7c41-4cec-8457-5a4c3b991dbb', '1.0',
   $json${"type": "object", "title": "KOTAK_POLICY_ISSUE_REQUEST", "required": ["offerId", "quoteNumber", "agents", "plan", "payment"], "properties": {"offerId": {"type": "string"}, "quoteNumber": {"type": "string"}, "agents": {"type": "array", "items": {"type": "object", "properties": {"agentNumber": {"type": "string"}}}}, "plan": {"type": "object", "properties": {"payablePremium": {"type": "number"}}}, "payment": {"type": "object", "properties": {"paymentMethod": {"type": "number"}, "vPaymentModeCode": {"type": "string"}, "paymentAddInfo": {"type": "object", "properties": {"cdAccountNumber": {"type": "string"}}}, "transaction": {"type": "object", "properties": {"transactionId": {"type": "string"}, "transactionDate": {"type": "string"}}}}}}}$json$,
   NULL, now(), NULL, true, false, 'system', 'system', now(), now())
ON CONFLICT (id) DO UPDATE SET json_schema = EXCLUDED.json_schema, is_active = true, is_deleted = false, updated_at = now();

-- 4) operation (headers copied from the Kotak quote operation, then the agent / partner number is set to 3224530000)
INSERT INTO api_operations
  (id, api_registry_id, api_endpoint_id, operation_code, api_category_id,
   protocol_id, http_method_id, path_template, request_schema_id, response_schema_id,
   headers_config, version, requires_encryption, is_active, is_deleted,
   created_by, updated_by, created_at, updated_at)
SELECT md5('api_operation:KOTAK_POLICY_ISSUE')::uuid::text, md5('api_registry:KOTAK_POLICY_ISSUE')::uuid::text,
       md5('api_endpoint:KOTAK_POLICY_ISSUE')::uuid::text, 'KOTAK_POLICY_ISSUE', 'f610044f-82b0-45c7-a444-2ff15c390660',
       o.protocol_id, o.http_method_id, NULL, md5('schema:KOTAK_POLICY_ISSUE_REQ')::uuid::text, NULL,
       jsonb_set(jsonb_set(o.headers_config, '{partnerCode}', '"3224530000"'), '{agentNumber}', '"3224530000"'),
       '1.0', false, true, false, 'system', 'system', now(), now()
  FROM api_operations o WHERE o.id = '38a41e48-a489-5a79-bfa5-e729570f4e1b'
ON CONFLICT (id) DO UPDATE SET api_endpoint_id = EXCLUDED.api_endpoint_id, request_schema_id = EXCLUDED.request_schema_id,
  headers_config = EXCLUDED.headers_config, api_category_id = EXCLUDED.api_category_id, is_active = true, is_deleted = false, updated_at = now();

-- 4b) DOWNLOAD: registry
INSERT INTO api_registry
  (id, i_registry_id, name, code, g_product_id, g_sub_product_id, variant_id, description, api_status_id,
   is_active, is_deleted, created_by, updated_by, created_at, updated_at)
VALUES
  (md5('api_registry:KOTAK_POLICY_DOWNLOAD')::uuid::text, 'bf55a922-22dc-5b90-af92-1065751d059a', 'Kotak Motor Policy Download', 'KOTAK_POLICY_DOWNLOAD',
   '683ce302-7eae-404c-ae21-21059d07a283', NULL, NULL, 'Kotak policy document (base64 PDF, uploaded and returned as PolicyUrl)',
   'a46a7b1c-e5b9-49ca-9832-08da7c80574b', true, false, 'system', 'system', now(), now())
ON CONFLICT (id) DO UPDATE SET name = EXCLUDED.name, description = EXCLUDED.description, is_active = true, is_deleted = false, updated_at = now();

-- 4c) DOWNLOAD: endpoint (token setup copied from the Kotak quote endpoint)
INSERT INTO api_endpoints
  (id, api_registry_id, environment_id, endpoint_url, protocol_id, auth_type_id, auth_config, timeout_ms,
   is_active, is_deleted, created_by, updated_by, created_at, updated_at)
SELECT md5('api_endpoint:KOTAK_POLICY_DOWNLOAD')::uuid::text, md5('api_registry:KOTAK_POLICY_DOWNLOAD')::uuid::text,
       e.environment_id, 'https://api.edge-nonprod.zurichkotak.com/zin/apdn/e/partner/uat/api/document/download-pdf?generatePdf=true',
       e.protocol_id, e.auth_type_id, e.auth_config, 60000, true, false, 'system', 'system', now(), now()
  FROM api_endpoints e WHERE e.id = '7cceb9fd-411a-5fb7-856b-df2ad90fa10c'
ON CONFLICT (id) DO UPDATE SET endpoint_url = EXCLUDED.endpoint_url, auth_type_id = EXCLUDED.auth_type_id,
  auth_config = EXCLUDED.auth_config, timeout_ms = EXCLUDED.timeout_ms, is_active = true, is_deleted = false, updated_at = now();

-- 4d) DOWNLOAD: request schema
INSERT INTO schemas
  (id, name, g_product_id, g_sub_product_id, api_category_id, schema_type_id, version,
   json_schema, compatibility_mode_id, effective_from, effective_to,
   is_active, is_deleted, created_by, updated_by, created_at, updated_at)
VALUES
  (md5('schema:KOTAK_POLICY_DOWNLOAD_REQ')::uuid::text, 'KOTAK_POLICY_DOWNLOAD_REQ', '683ce302-7eae-404c-ae21-21059d07a283', NULL,
   'f610044f-82b0-45c7-a444-2ff15c390660', '17af23e2-7c41-4cec-8457-5a4c3b991dbb', '1.0',
   $json${"type": "object", "title": "KOTAK_POLICY_DOWNLOAD_REQUEST", "required": ["policyNo"], "properties": {"policyNo": {"type": "string"}}}$json$,
   NULL, now(), NULL, true, false, 'system', 'system', now(), now())
ON CONFLICT (id) DO UPDATE SET json_schema = EXCLUDED.json_schema, is_active = true, is_deleted = false, updated_at = now();

-- 4e) DOWNLOAD: operation (only Content-Type; the token header comes from the endpoint auth_config)
INSERT INTO api_operations
  (id, api_registry_id, api_endpoint_id, operation_code, api_category_id,
   protocol_id, http_method_id, path_template, request_schema_id, response_schema_id,
   headers_config, version, requires_encryption, is_active, is_deleted,
   created_by, updated_by, created_at, updated_at)
SELECT md5('api_operation:KOTAK_POLICY_DOWNLOAD')::uuid::text, md5('api_registry:KOTAK_POLICY_DOWNLOAD')::uuid::text,
       md5('api_endpoint:KOTAK_POLICY_DOWNLOAD')::uuid::text, 'KOTAK_POLICY_DOWNLOAD', 'f610044f-82b0-45c7-a444-2ff15c390660',
       o.protocol_id, o.http_method_id, NULL, md5('schema:KOTAK_POLICY_DOWNLOAD_REQ')::uuid::text, NULL,
       '{"Content-Type": "application/json"}'::jsonb,
       '1.0', false, true, false, 'system', 'system', now(), now()
  FROM api_operations o WHERE o.id = '38a41e48-a489-5a79-bfa5-e729570f4e1b'
ON CONFLICT (id) DO UPDATE SET api_endpoint_id = EXCLUDED.api_endpoint_id, request_schema_id = EXCLUDED.request_schema_id,
  headers_config = EXCLUDED.headers_config, api_category_id = EXCLUDED.api_category_id, is_active = true, is_deleted = false, updated_at = now();

-- 4f) the empty cdAccountNumber row of the first version is switched off (empty values are not sent)
UPDATE field_mappings SET is_active = false, is_deleted = true, updated_at = now()
 WHERE id = md5('kotak-pol-req-payment.paymentAddInfo.cdAccountNumber')::uuid::text;

-- 5) request mappings (9)
INSERT INTO field_mappings
  (id, field_id, i_registry_id, api_category_id, external_field_path, data_direction_id,
   transform_fn_id, is_external_only_field, mapping_config,
   is_array_mapping, array_depth, version, is_active, is_deleted,
   created_by, updated_by, created_at, updated_at)
VALUES
  (md5('kotak-pol-req-offerId')::uuid::text, NULL, 'bf55a922-22dc-5b90-af92-1065751d059a', 'f610044f-82b0-45c7-a444-2ff15c390660', 'offerId', '17af23e2-7c41-4cec-8457-5a4c3b991dbb', NULL, false,
   $j${"sourceType": "CONDITIONAL_LOGIC", "omitIfEmpty": true, "conditions": [{"when": "EXISTS", "field": "policyNumber", "then": ""}, {"when": "DEFAULT", "then": {"sourceType": "USER_INPUT", "sourcePath": "offerId"}}]}$j$::jsonb,
   false, 0, '1.0', true, false, 'system', 'system', now(), now()),
  (md5('kotak-pol-req-quoteNumber')::uuid::text, NULL, 'bf55a922-22dc-5b90-af92-1065751d059a', 'f610044f-82b0-45c7-a444-2ff15c390660', 'quoteNumber', '17af23e2-7c41-4cec-8457-5a4c3b991dbb', NULL, false,
   $j${"sourceType": "CONDITIONAL_LOGIC", "omitIfEmpty": true, "conditions": [{"when": "EXISTS", "field": "policyNumber", "then": ""}, {"when": "DEFAULT", "then": {"sourceType": "URL_TEMPLATE", "template": "{v}", "params": {"v": "quoteId"}}}]}$j$::jsonb,
   false, 0, '1.0', true, false, 'system', 'system', now(), now()),
  (md5('kotak-pol-req-agents[0].agentNumber')::uuid::text, NULL, 'bf55a922-22dc-5b90-af92-1065751d059a', 'f610044f-82b0-45c7-a444-2ff15c390660', 'agents[0].agentNumber', '17af23e2-7c41-4cec-8457-5a4c3b991dbb', NULL, false,
   $j${"sourceType": "CONDITIONAL_LOGIC", "omitIfEmpty": true, "conditions": [{"when": "EXISTS", "field": "policyNumber", "then": ""}, {"when": "DEFAULT", "then": "3224530000"}]}$j$::jsonb,
   false, 0, '1.0', true, false, 'system', 'system', now(), now()),
  (md5('kotak-pol-req-plan.payablePremium')::uuid::text, NULL, 'bf55a922-22dc-5b90-af92-1065751d059a', 'f610044f-82b0-45c7-a444-2ff15c390660', 'plan.payablePremium', '17af23e2-7c41-4cec-8457-5a4c3b991dbb', NULL, false,
   $j${"sourceType": "CONDITIONAL_LOGIC", "omitIfEmpty": true, "conditions": [{"when": "EXISTS", "field": "policyNumber", "then": ""}, {"when": "DEFAULT", "then": {"sourceType": "USER_INPUT", "sourcePath": "total_amount", "transformFn": {"type": "currency_to_number", "decimals": 0}}}]}$j$::jsonb,
   false, 0, '1.0', true, false, 'system', 'system', now(), now()),
  (md5('kotak-pol-req-payment.paymentMethod')::uuid::text, NULL, 'bf55a922-22dc-5b90-af92-1065751d059a', 'f610044f-82b0-45c7-a444-2ff15c390660', 'payment.paymentMethod', '17af23e2-7c41-4cec-8457-5a4c3b991dbb', NULL, false,
   $j${"sourceType": "CONDITIONAL_LOGIC", "omitIfEmpty": true, "conditions": [{"when": "EXISTS", "field": "policyNumber", "then": ""}, {"when": "DEFAULT", "then": 31}]}$j$::jsonb,
   false, 0, '1.0', true, false, 'system', 'system', now(), now()),
  (md5('kotak-pol-req-payment.vPaymentModeCode')::uuid::text, NULL, 'bf55a922-22dc-5b90-af92-1065751d059a', 'f610044f-82b0-45c7-a444-2ff15c390660', 'payment.vPaymentModeCode', '17af23e2-7c41-4cec-8457-5a4c3b991dbb', NULL, false,
   $j${"sourceType": "CONDITIONAL_LOGIC", "omitIfEmpty": true, "conditions": [{"when": "EXISTS", "field": "policyNumber", "then": ""}, {"when": "DEFAULT", "then": "PA"}]}$j$::jsonb,
   false, 0, '1.0', true, false, 'system', 'system', now(), now()),
  (md5('kotak-pol-req-payment.transaction.transactionId')::uuid::text, NULL, 'bf55a922-22dc-5b90-af92-1065751d059a', 'f610044f-82b0-45c7-a444-2ff15c390660', 'payment.transaction.transactionId', '17af23e2-7c41-4cec-8457-5a4c3b991dbb', NULL, false,
   $j${"sourceType": "CONDITIONAL_LOGIC", "omitIfEmpty": true, "conditions": [{"when": "EXISTS", "field": "policyNumber", "then": ""}, {"when": "DEFAULT", "then": {"sourceType": "URL_TEMPLATE", "template": "{v}", "params": {"v": "Transaction_ID"}}}]}$j$::jsonb,
   false, 0, '1.0', true, false, 'system', 'system', now(), now()),
  (md5('kotak-pol-req-payment.transaction.transactionDate')::uuid::text, NULL, 'bf55a922-22dc-5b90-af92-1065751d059a', 'f610044f-82b0-45c7-a444-2ff15c390660', 'payment.transaction.transactionDate', '17af23e2-7c41-4cec-8457-5a4c3b991dbb', NULL, false,
   $j${"sourceType": "CONDITIONAL_LOGIC", "omitIfEmpty": true, "conditions": [{"when": "EXISTS", "field": "policyNumber", "then": ""}, {"when": "DEFAULT", "then": {"sourceType": "COMPUTED_FIELD", "formula": "todayDate", "format": "YYYY-MM-DD"}}]}$j$::jsonb,
   false, 0, '1.0', true, false, 'system', 'system', now(), now()),
  (md5('kotak-pol-req-policyNo')::uuid::text, NULL, 'bf55a922-22dc-5b90-af92-1065751d059a', 'f610044f-82b0-45c7-a444-2ff15c390660', 'policyNo', '17af23e2-7c41-4cec-8457-5a4c3b991dbb', NULL, false,
   $j${"sourceType": "USER_INPUT", "sourcePath": "policyNumber", "omitIfEmpty": true}$j$::jsonb,
   false, 0, '1.0', true, false, 'system', 'system', now(), now())
ON CONFLICT (id) DO UPDATE SET external_field_path = EXCLUDED.external_field_path, mapping_config = EXCLUDED.mapping_config,
  data_direction_id = EXCLUDED.data_direction_id, api_category_id = EXCLUDED.api_category_id, is_active = true, is_deleted = false, updated_at = now();

-- 6) response mappings (9)
INSERT INTO field_mappings
  (id, field_id, i_registry_id, api_category_id, external_field_path, data_direction_id,
   transform_fn_id, is_external_only_field, mapping_config,
   is_array_mapping, array_depth, version, is_active, is_deleted,
   created_by, updated_by, created_at, updated_at)
VALUES
  (md5('kotak-pol-res-policyNumber')::uuid::text, NULL, 'bf55a922-22dc-5b90-af92-1065751d059a', 'f610044f-82b0-45c7-a444-2ff15c390660', 'policyNumber', 'f964791f-e795-41f2-8ca9-2635bd2b1c80', NULL, false,
   $j${"sourceType": "USER_INPUT", "sourcePath": "policyNumber", "omitIfEmpty": true}$j$::jsonb,
   false, 0, '1.0', true, false, 'system', 'system', now(), now()),
  (md5('kotak-pol-res-policyNo')::uuid::text, NULL, 'bf55a922-22dc-5b90-af92-1065751d059a', 'f610044f-82b0-45c7-a444-2ff15c390660', 'policyNo', 'f964791f-e795-41f2-8ca9-2635bd2b1c80', NULL, false,
   $j${"sourceType": "USER_INPUT", "sourcePath": "policyNumber", "omitIfEmpty": true}$j$::jsonb,
   false, 0, '1.0', true, false, 'system', 'system', now(), now()),
  (md5('kotak-pol-res-policyDetails.policyStartDate')::uuid::text, NULL, 'bf55a922-22dc-5b90-af92-1065751d059a', 'f610044f-82b0-45c7-a444-2ff15c390660', 'policyDetails.policyStartDate', 'f964791f-e795-41f2-8ca9-2635bd2b1c80', NULL, false,
   $j${"sourceType": "USER_INPUT", "sourcePath": "effectiveDate", "omitIfEmpty": true}$j$::jsonb,
   false, 0, '1.0', true, false, 'system', 'system', now(), now()),
  (md5('kotak-pol-res-policyDetails.policyEndDate')::uuid::text, NULL, 'bf55a922-22dc-5b90-af92-1065751d059a', 'f610044f-82b0-45c7-a444-2ff15c390660', 'policyDetails.policyEndDate', 'f964791f-e795-41f2-8ca9-2635bd2b1c80', NULL, false,
   $j${"sourceType": "USER_INPUT", "sourcePath": "expiryDate", "omitIfEmpty": true}$j$::jsonb,
   false, 0, '1.0', true, false, 'system', 'system', now(), now()),
  (md5('kotak-pol-res-policyHolderName')::uuid::text, NULL, 'bf55a922-22dc-5b90-af92-1065751d059a', 'f610044f-82b0-45c7-a444-2ff15c390660', 'policyHolderName', 'f964791f-e795-41f2-8ca9-2635bd2b1c80', NULL, false,
   $j${"sourceType": "USER_INPUT", "sourcePath": "policyHolder.fullName", "omitIfEmpty": true, "transformFn": {"type": "regex_replace", "pattern": "\\s+", "replacement": " "}}$j$::jsonb,
   false, 0, '1.0', true, false, 'system', 'system', now(), now()),
  (md5('kotak-pol-res-premium.totalPremium')::uuid::text, NULL, 'bf55a922-22dc-5b90-af92-1065751d059a', 'f610044f-82b0-45c7-a444-2ff15c390660', 'premium.totalPremium', 'f964791f-e795-41f2-8ca9-2635bd2b1c80', NULL, false,
   $j${"sourceType": "USER_INPUT", "sourcePath": "plan.payablePremium", "omitIfEmpty": true}$j$::jsonb,
   false, 0, '1.0', true, false, 'system', 'system', now(), now()),
  (md5('kotak-pol-res-PolicyUrl')::uuid::text, NULL, 'bf55a922-22dc-5b90-af92-1065751d059a', 'f610044f-82b0-45c7-a444-2ff15c390660', 'PolicyUrl', 'f964791f-e795-41f2-8ca9-2635bd2b1c80', NULL, false,
   $j${"sourceType": "COMPUTED_FIELD", "formula": "uploadBase64Document", "sourcePath": "pdfData", "extension": "pdf", "mimeType": "application/pdf", "omitIfEmpty": true}$j$::jsonb,
   false, 0, '1.0', true, false, 'system', 'system', now(), now()),
  (md5('kotak-pol-res-Status')::uuid::text, NULL, 'bf55a922-22dc-5b90-af92-1065751d059a', 'f610044f-82b0-45c7-a444-2ff15c390660', 'Status', 'f964791f-e795-41f2-8ca9-2635bd2b1c80', NULL, false,
   $j${"sourceType": "CONDITIONAL_LOGIC", "conditions": [{"when": "EXISTS", "field": "vErrorMessage", "then": "Fail"}, {"when": "EXISTS", "field": "error", "then": "Fail"}, {"when": "EXISTS", "field": "message", "then": "Fail"}, {"when": "EXISTS", "field": "policyNumber", "then": "Success"}, {"when": "EQUALS", "field": "success", "equals": true, "then": "Success"}, {"when": "DEFAULT", "then": "Fail"}]}$j$::jsonb,
   false, 0, '1.0', true, false, 'system', 'system', now(), now()),
  (md5('kotak-pol-res-ErrorMessage')::uuid::text, NULL, 'bf55a922-22dc-5b90-af92-1065751d059a', 'f610044f-82b0-45c7-a444-2ff15c390660', 'ErrorMessage', 'f964791f-e795-41f2-8ca9-2635bd2b1c80', NULL, false,
   $j${"sourceType": "CONDITIONAL_LOGIC", "conditions": [{"when": "EXISTS", "field": "vErrorMessage", "then": {"sourceType": "USER_INPUT", "sourcePath": "vErrorMessage"}}, {"when": "EXISTS", "field": "error", "then": {"sourceType": "USER_INPUT", "sourcePath": "error"}}, {"when": "EXISTS", "field": "message", "then": {"sourceType": "USER_INPUT", "sourcePath": "message"}}, {"when": "NOT_EMPTY", "field": "errorMessage", "then": {"sourceType": "USER_INPUT", "sourcePath": "errorMessage"}}, {"when": "EXISTS", "field": "policyNumber", "then": ""}, {"when": "EQUALS", "field": "success", "equals": true, "then": ""}, {"when": "DEFAULT", "then": "Kotak could not complete the request. Please try again."}]}$j$::jsonb,
   false, 0, '1.0', true, false, 'system', 'system', now(), now())
ON CONFLICT (id) DO UPDATE SET external_field_path = EXCLUDED.external_field_path, mapping_config = EXCLUDED.mapping_config,
  data_direction_id = EXCLUDED.data_direction_id, api_category_id = EXCLUDED.api_category_id, is_active = true, is_deleted = false, updated_at = now();

-- 7) CHECK: expect 2 operations (ISSUE + DOWNLOAD), request 9, response 9 (rows of the Kotak insurer in this category)
SELECT o.operation_code, o.headers_config->>'agentNumber' AS agent_header, e.endpoint_url,
  (SELECT count(*) FROM field_mappings m WHERE m.id::text IN (SELECT md5('kotak-pol-req-' || x)::uuid::text FROM unnest(ARRAY['offerId','quoteNumber','agents[0].agentNumber','plan.payablePremium','payment.paymentMethod','payment.vPaymentModeCode','payment.transaction.transactionId','payment.transaction.transactionDate','policyNo']) x) AND m.is_active AND NOT m.is_deleted) AS request_rows,
  (SELECT count(*) FROM field_mappings m WHERE m.id::text IN (SELECT md5('kotak-pol-res-' || x)::uuid::text FROM unnest(ARRAY['policyNumber','policyNo','policyDetails.policyStartDate','policyDetails.policyEndDate','policyHolderName','premium.totalPremium','PolicyUrl','Status','ErrorMessage']) x) AND m.is_active AND NOT m.is_deleted) AS response_rows
FROM api_operations o JOIN api_endpoints e ON e.id = o.api_endpoint_id WHERE o.id IN (md5('api_operation:KOTAK_POLICY_ISSUE')::uuid::text, md5('api_operation:KOTAK_POLICY_DOWNLOAD')::uuid::text) ORDER BY o.operation_code;

COMMIT;

-- =====================================================================================
-- KOTAK POLICY ISSUE (step 2)  -  run on the ORCHESTRATION database. Safe to re-run.
-- Adds to the policy workflow (59638b80-d35d-4a3e-beea-82981aacff0a):  30 PREP_KOTAK_POLICY_CTX -> 31 KOTAK_POLICY_ISSUE -> 32 PREP_KOTAK_POLICY_DL_CTX -> 33 KOTAK_POLICY_DOWNLOAD   (Kotak only)
-- =====================================================================================
BEGIN;

INSERT INTO workflow_steps
  (id, workflow_dictionary_id, step_code, step_name, step_type_id, step_order, is_parallel, is_optional, config,
   is_active, is_deleted, created_by, updated_by, created_at, updated_at)
VALUES
  (md5('wf_step:PREP_KOTAK_POLICY_CTX')::uuid::text, '59638b80-d35d-4a3e-beea-82981aacff0a', 'PREP_KOTAK_POLICY_CTX', 'Prepare Kotak Policy Context',
   'ccacccb0-7bb8-4f2e-8c84-e88dc43955f2', 30, false, false,
   $j${"sources": [{"stepCode": "KOTAK_PROPOSAL", "mandatory": true, "sourceType": "output", "workflowCode": "MTOR_PROPOSAL_WF"}], "mappings": [{"from": "quoteNumber", "to": "offerId"}, {"from": "proposalId", "to": "quoteId"}, {"from": "premium.totalPremium", "to": "total_amount"}, {"from": "extQuoteId", "to": "Transaction_ID"}], "mandatory": true}$j$::jsonb, true, false, 'system', 'system', now(), now()),
  (md5('wf_step:KOTAK_POLICY_ISSUE')::uuid::text, '59638b80-d35d-4a3e-beea-82981aacff0a', 'KOTAK_POLICY_ISSUE', 'Kotak Policy Issue',
   '9a1b2c44-4d11-4b0b-a111-3eab90102021', 31, false, false,
   $j${"instanceKeyPath": "policyNumber"}$j$::jsonb, true, false, 'system', 'system', now(), now()),
  (md5('wf_step:PREP_KOTAK_POLICY_DL_CTX')::uuid::text, '59638b80-d35d-4a3e-beea-82981aacff0a', 'PREP_KOTAK_POLICY_DL_CTX', 'Prepare Kotak Policy Download Context',
   'ccacccb0-7bb8-4f2e-8c84-e88dc43955f2', 32, false, false,
   $j${"sources": [{"stepCode": "KOTAK_POLICY_ISSUE", "mandatory": true, "sourceType": "output", "workflowCode": "MTOR_POLICY_DOWNLOAD_WF"}], "mappings": [{"from": "policyNumber", "to": "policyNumber"}], "mandatory": true}$j$::jsonb, true, false, 'system', 'system', now(), now()),
  (md5('wf_step:KOTAK_POLICY_DOWNLOAD')::uuid::text, '59638b80-d35d-4a3e-beea-82981aacff0a', 'KOTAK_POLICY_DOWNLOAD', 'Kotak Policy Download',
   '9a1b2c44-4d11-4b0b-a111-3eab90102021', 33, false, false, '{}'::jsonb, true, false, 'system', 'system', now(), now())
ON CONFLICT (id) DO UPDATE SET step_name = EXCLUDED.step_name, step_order = EXCLUDED.step_order, config = EXCLUDED.config,
  is_active = true, is_deleted = false, updated_at = now();

INSERT INTO workflow_bindings
  (id, workflow_step_id, binding_type_id, binding_id, environment_id,
   is_active, is_deleted, created_by, updated_by, created_at, updated_at)
VALUES
  (md5('wf_binding:KOTAK_POLICY_ISSUE')::uuid::text, md5('wf_step:KOTAK_POLICY_ISSUE')::uuid::text,
   'a1c9b001-1f55-4f12-9a21-5aef10204041', md5('api_operation:KOTAK_POLICY_ISSUE')::uuid::text,
   '18bbb0bb-828f-4bed-9d3e-cf9d1fb4d8bd', true, false, 'system', 'system', now(), now()),
  (md5('wf_binding:KOTAK_POLICY_DOWNLOAD')::uuid::text, md5('wf_step:KOTAK_POLICY_DOWNLOAD')::uuid::text,
   'a1c9b001-1f55-4f12-9a21-5aef10204041', md5('api_operation:KOTAK_POLICY_DOWNLOAD')::uuid::text,
   '18bbb0bb-828f-4bed-9d3e-cf9d1fb4d8bd', true, false, 'system', 'system', now(), now())
ON CONFLICT (id) DO UPDATE SET binding_id = EXCLUDED.binding_id, is_active = true, is_deleted = false, updated_at = now();

INSERT INTO insurer_workflow_config
  (id, i_registry_id, workflow_id, workflow_step_id, is_active, is_deleted, created_by, updated_by, created_at, updated_at)
VALUES
  (md5('iwc:PREP_KOTAK_POLICY_CTX')::uuid::text, 'bf55a922-22dc-5b90-af92-1065751d059a', '59638b80-d35d-4a3e-beea-82981aacff0a', md5('wf_step:PREP_KOTAK_POLICY_CTX')::uuid::text, true, false, 'system', 'system', now(), now()),
  (md5('iwc:KOTAK_POLICY_ISSUE')::uuid::text, 'bf55a922-22dc-5b90-af92-1065751d059a', '59638b80-d35d-4a3e-beea-82981aacff0a', md5('wf_step:KOTAK_POLICY_ISSUE')::uuid::text, true, false, 'system', 'system', now(), now()),
  (md5('iwc:PREP_KOTAK_POLICY_DL_CTX')::uuid::text, 'bf55a922-22dc-5b90-af92-1065751d059a', '59638b80-d35d-4a3e-beea-82981aacff0a', md5('wf_step:PREP_KOTAK_POLICY_DL_CTX')::uuid::text, true, false, 'system', 'system', now(), now()),
  (md5('iwc:KOTAK_POLICY_DOWNLOAD')::uuid::text, 'bf55a922-22dc-5b90-af92-1065751d059a', '59638b80-d35d-4a3e-beea-82981aacff0a', md5('wf_step:KOTAK_POLICY_DOWNLOAD')::uuid::text, true, false, 'system', 'system', now(), now())
ON CONFLICT (id) DO UPDATE SET workflow_step_id = EXCLUDED.workflow_step_id, is_active = true, is_deleted = false, updated_at = now();

-- CHECK: expect 4 rows (30, 31, 32, 33); ISSUE and DOWNLOAD have a binding
SELECT s.step_order, s.step_code, (b.binding_id IS NOT NULL) AS has_binding
FROM insurer_workflow_config c
JOIN workflow_steps s ON s.id = c.workflow_step_id
LEFT JOIN workflow_bindings b ON b.workflow_step_id = s.id
WHERE c.i_registry_id = 'bf55a922-22dc-5b90-af92-1065751d059a' AND c.workflow_id = '59638b80-d35d-4a3e-beea-82981aacff0a' AND c.is_active AND NOT c.is_deleted
ORDER BY s.step_order;

-- SAFETY (expect 0 rows): other insurers that use this workflow but have NO config row would also run the Kotak steps
SELECT DISTINCT ir.id AS insurer_registry_id
FROM (SELECT DISTINCT i_registry_id AS id FROM insurer_workflow_config WHERE is_deleted = false) ir
WHERE ir.id <> 'bf55a922-22dc-5b90-af92-1065751d059a'
  AND NOT EXISTS (SELECT 1 FROM insurer_workflow_config c WHERE c.i_registry_id = ir.id AND c.workflow_id = '59638b80-d35d-4a3e-beea-82981aacff0a' AND c.is_deleted = false);

COMMIT;

BEGIN;

UPDATE field_mappings SET mapping_config = $j$
{"sourceType": "CONDITIONAL_LOGIC", "conditions": [
  {"when": "EXISTS", "field": "vErrorMessage", "then": "Fail"},
  {"when": "EXISTS", "field": "error", "then": "Fail"},
  {"when": "EXISTS", "field": "message", "then": "Fail"},
  {"when": "EXISTS", "field": "policyNumber", "then": "Success"},
  {"when": "EXISTS", "field": "pdfData", "then": "Success"},
  {"when": "EQUALS", "field": "success", "equals": true, "then": "Success"},
  {"when": "DEFAULT", "then": "Fail"}]}
$j$::jsonb, updated_at = now()
WHERE id = md5('kotak-pol-res-Status')::uuid::text;

UPDATE field_mappings SET mapping_config = $j$
{"sourceType": "CONDITIONAL_LOGIC", "conditions": [
  {"when": "EXISTS", "field": "vErrorMessage", "then": {"sourceType": "USER_INPUT", "sourcePath": "vErrorMessage"}},
  {"when": "EXISTS", "field": "error", "then": {"sourceType": "USER_INPUT", "sourcePath": "error"}},
  {"when": "EXISTS", "field": "message", "then": {"sourceType": "USER_INPUT", "sourcePath": "message"}},
  {"when": "NOT_EMPTY", "field": "errorMessage", "then": {"sourceType": "USER_INPUT", "sourcePath": "errorMessage"}},
  {"when": "EXISTS", "field": "policyNumber", "then": ""},
  {"when": "EXISTS", "field": "pdfData", "then": ""},
  {"when": "EQUALS", "field": "success", "equals": true, "then": ""},
  {"when": "DEFAULT", "then": "Kotak could not complete the request. Please try again."}]}
$j$::jsonb, updated_at = now()
WHERE id = md5('kotak-pol-res-ErrorMessage')::uuid::text;

SELECT external_field_path, is_active, left(mapping_config::text, 70) AS cfg
FROM field_mappings
WHERE id IN (md5('kotak-pol-res-Status')::uuid::text, md5('kotak-pol-res-ErrorMessage')::uuid::text);

COMMIT;

UPDATE field_mappings
   SET mapping_config = mapping_config || '{"autoDetect": true}'::jsonb,
       updated_at = now()
 WHERE id = md5('kotak-pol-res-PolicyUrl')::uuid::text;

SELECT external_field_path, mapping_config
FROM field_mappings
WHERE id = md5('kotak-pol-res-PolicyUrl')::uuid::text;

   UPDATE field_mappings
      SET mapping_config = mapping_config || '{"autoDetect": true}'::jsonb, updated_at = now()
    WHERE id = md5('kotak-pol-res-PolicyUrl')::uuid::text;\


    UPDATE field_mappings
SET mapping_config = mapping_config || '{"pathEnvKey":"PATH_INS_LEADS_POL_DOC"}'::jsonb,
    updated_at = now()
WHERE id = md5('kotak-pol-res-PolicyUrl')::uuid::text;

SELECT external_field_path, mapping_config->>'formula' AS formula, mapping_config->>'pathEnvKey' AS path_env_key
FROM field_mappings WHERE id = md5('kotak-pol-res-PolicyUrl')::uuid::text;


BEGIN;

UPDATE field_mappings
   SET is_active = false, is_deleted = true, updated_at = now()
 WHERE id = md5('kotak-pol-res-PolicyUrl')::uuid::text;

INSERT INTO field_mappings
  (id, field_id, i_registry_id, api_category_id, external_field_path, data_direction_id,
   transform_fn_id, is_external_only_field, mapping_config,
   is_array_mapping, array_depth, version, is_active, is_deleted,
   created_by, updated_by, created_at, updated_at)
VALUES
  (md5('kotak-pol-res-PolicyPdfBase64')::uuid::text, NULL,
   'bf55a922-22dc-5b90-af92-1065751d059a', 'f610044f-82b0-45c7-a444-2ff15c390660',
   'PolicyPdfBase64', 'f964791f-e795-41f2-8ca9-2635bd2b1c80', NULL, false,
   $j${"sourceType": "COMPUTED_FIELD", "formula": "extractBase64Document", "sourcePath": "pdfData", "omitIfEmpty": true}$j$::jsonb,
   false, 0, '1.0', true, false, 'system', 'system', now(), now())
ON CONFLICT (id) DO UPDATE SET mapping_config = EXCLUDED.mapping_config,
  is_active = true, is_deleted = false, updated_at = now();

SELECT external_field_path, is_active, left(mapping_config::text, 90) AS cfg
FROM field_mappings
WHERE id IN (md5('kotak-pol-res-PolicyUrl')::uuid::text, md5('kotak-pol-res-PolicyPdfBase64')::uuid::text);

COMMIT;