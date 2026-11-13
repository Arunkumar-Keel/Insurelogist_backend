#!/usr/bin/env node
/**
 * kotak.seed.js - one-file seed for the Zurich Kotak motor "offers" integration
 * (New Business 1063 / Roll Over 1011 / TP-only 1013 / OD-only 1067, UAT).
 *
 * Replays, in order, every SQL step of the working setup against the five
 * databases it touches, one transaction per step. Every step is an upsert or
 * guarded, so the script can be re-run safely.
 *
 * No .env is used: the database URLs and Kotak UAT credentials are set in the
 * CONFIG block below - edit them there if your local setup differs.
 *
 * Prerequisites
 *   1. Migrations done and your BASE data seeded first (master data, insurer
 *      "Kotak", key-value categories, environments, workflow dictionary, ...).
 *   2. npm package `pg`:   pnpm add -D -w pg
 *
 * Usage
 *   node kotak.seed.js                 run everything
 *   node kotak.seed.js --dry-run       list the steps, touch nothing
 *   node kotak.seed.js --only=api      run only one DB: motor | api | orch | master | insurelogist
 *   node kotak.seed.js --continue      keep going after a failed step
 */
"use strict";

// ----------------------------- CONFIG --------------------------------------
const DB_URLS = {
  motor: "postgresql://postgres:postgres@localhost:5432/motor_insurer_management_local",
  api: "postgresql://postgres:postgres@localhost:5432/api_engine",
  orch: "postgresql://postgres:postgres@localhost:5432/orchestration-svc",
  // master-management DB (general_addon etc). LOCAL database only - change the name if yours differs.
  master: "postgresql://postgres:postgres@localhost:5432/master_management_local",
  insurelogist: "postgresql://postgres:postgres@localhost:5432/insurelogist",
};
// Only used for the optional MH01BG8910 test RC row; skipped if it cannot connect.
const OPTIONAL_DB = new Set(["insurelogist"]);

// Kotak UAT credentials
const SECRETS = {
  __KOTAK_BASIC_TOKEN__: "Y2U5NzBiMmUyOGJiNGI1NDliNDRkMDZlZjAwZDczNDM6QWRFMTc2QWExYkQ0NEExNkJDOTBFRTMyREFBQjFiNTQ=",
  __KOTAK_CLIENT_ID__: "79th7etoakht3h84jm50fp5j4i",
  __KOTAK_CLIENT_SECRET__: "1ki0358t6vvr9i0v695ocjeksao0e4ae7rc0jo73mjufu23ldjsm",
};
// ---------------------------------------------------------------------------

const args = process.argv.slice(2);
const DRY = args.includes("--dry-run");
const KEEP_GOING = args.includes("--continue");
const ONLY = (args.find((a) => a.startsWith("--only=")) || "").split("=")[1];

const STEPS = [
  {
    db: 'motor',
    name: '01 Fuel KV (Petrol)',
    sql: `
INSERT INTO insurer_key_value_store
  (id, g_insurer_id, category_id, base_kvs_id, code, key_name, parent_key_id,
   is_active, is_deleted, created_by, updated_by, created_at, updated_at)
VALUES
  ('d99ebf5a-2c6d-5bf1-9673-06d656a92291',        -- uuid5(Kotak gInsurerId, 'insurer_key_value_store:fuel:Petrol')
   '6c9f2bdb-d891-48d1-ab63-3ae95acdcca9',        -- Kotak gInsurerId
   '1f65b908-4164-4101-90ab-4d802758e9be',        -- category "Fuel Type"
   '8a1f0b21-1a11-4b11-9c11-101010101001',        -- motor_key_value_store.id = Petrol
   'Petrol',                                      -- Kotak TXT_FUEL
   'Petrol', NULL,
   true, false, 'system', 'system', now(), now())
ON CONFLICT (id) DO UPDATE SET
  g_insurer_id = EXCLUDED.g_insurer_id,
  category_id  = EXCLUDED.category_id,
  base_kvs_id  = EXCLUDED.base_kvs_id,
  code         = EXCLUDED.code,
  key_name     = EXCLUDED.key_name,
  is_active    = EXCLUDED.is_active,
  is_deleted   = EXCLUDED.is_deleted,
  updated_by   = EXCLUDED.updated_by,
  updated_at   = now();
`,
  },
  {
    db: 'motor',
    name: '02 Insurer make (MARUTI)',
    sql: `
INSERT INTO insurer_make
  (id, g_insurer_id, m_make_id, code, name,
   is_active, is_deleted, created_by, updated_by, created_at, updated_at)
VALUES
  ('21a9a6ff-f748-569c-902e-603a03dcf514',        -- uuid5(G, 'insurer_make:14')
   '6c9f2bdb-d891-48d1-ab63-3ae95acdcca9',
   'dfe9bf5a-b5d4-4d48-8bda-90a64e36e066',        -- motor_make.id (MARUTI SUZUKI)
   '14',                                          -- MAKECODE
   'MARUTI',                                      -- MANUFACTURER
   true, false, 'system', 'system', now(), now())
ON CONFLICT (id) DO UPDATE SET
  g_insurer_id = EXCLUDED.g_insurer_id,
  m_make_id    = EXCLUDED.m_make_id,
  code         = EXCLUDED.code,
  name         = EXCLUDED.name,
  is_active    = EXCLUDED.is_active,
  is_deleted   = EXCLUDED.is_deleted,
  updated_by   = EXCLUDED.updated_by,
  updated_at   = now();
`,
  },
  {
    db: 'motor',
    name: '03 Insurer model (ALTO 800)',
    sql: `
INSERT INTO insurer_model
  (id, g_insurer_id, m_model_id, code, name, i_make_id,
   is_active, is_deleted, created_by, updated_by, created_at, updated_at)
VALUES
  ('13996c90-803a-5baa-b9bc-9a31dcc4af2d',        -- uuid5(G, 'insurer_model:14|ALTO 800')
   '6c9f2bdb-d891-48d1-ab63-3ae95acdcca9',
   '6a4e3275-b362-486c-9c2d-9ab4750e9ccb',        -- motor_model.id (ALTO 800)
   'ALTO 800',                                    -- Kotak has no model code, so the name is used
   'ALTO 800',                                    -- VEHICLEMODEL
   '21a9a6ff-f748-569c-902e-603a03dcf514',        -- insurer_make.id from step 2
   true, false, 'system', 'system', now(), now())
ON CONFLICT (id) DO UPDATE SET
  g_insurer_id = EXCLUDED.g_insurer_id,
  m_model_id   = EXCLUDED.m_model_id,
  code         = EXCLUDED.code,
  name         = EXCLUDED.name,
  i_make_id    = EXCLUDED.i_make_id,
  is_active    = EXCLUDED.is_active,
  is_deleted   = EXCLUDED.is_deleted,
  updated_by   = EXCLUDED.updated_by,
  updated_at   = now();
`,
  },
  {
    db: 'motor',
    name: '04 Insurer variant (LXI)',
    sql: `
INSERT INTO insurer_variant
  (id, g_insurer_id, m_variant_id, code, name, i_model_id, i_fuel_type_id,
   i_body_type_id, i_body_style_id, engine_capacity, seat_capacity, carrying_capacity, wheels, launch_year,
   is_active, is_deleted, created_by, updated_by, created_at, updated_at)
VALUES
  ('56e30cfa-a09b-5e66-bd69-3defadb49f28',        -- uuid5(G, 'insurer_variant:109')
   '6c9f2bdb-d891-48d1-ab63-3ae95acdcca9',
   'e5654f5f-3eff-4b58-af13-c9cb97654f7c',        -- motor_variant.id (ALTO 800 LXI, Petrol)
   '109',                                         -- VEHICLEMODELCODE
   'ALTO 800 LXI BS - IV',                        -- VEHICLEMODEL + TXT_VARIANT
   '13996c90-803a-5baa-b9bc-9a31dcc4af2d',        -- insurer_model.id from step 3
   'd99ebf5a-2c6d-5bf1-9673-06d656a92291',        -- Kotak fuel "Petrol" from step 1
   NULL, NULL,                                    -- no body type/style in Kotak's sheet
   796, 5, NULL, 4, NULL,                         -- CUBICCAPACITY, SEATINGCAPACITY, -, NUMBEROFWHEELS, -
   true, false, 'system', 'system', now(), now())
ON CONFLICT (id) DO UPDATE SET
  g_insurer_id    = EXCLUDED.g_insurer_id,
  m_variant_id    = EXCLUDED.m_variant_id,
  code            = EXCLUDED.code,
  name            = EXCLUDED.name,
  i_model_id      = EXCLUDED.i_model_id,
  i_fuel_type_id  = EXCLUDED.i_fuel_type_id,
  engine_capacity = EXCLUDED.engine_capacity,
  seat_capacity   = EXCLUDED.seat_capacity,
  wheels          = EXCLUDED.wheels,
  is_active       = EXCLUDED.is_active,
  is_deleted      = EXCLUDED.is_deleted,
  updated_by      = EXCLUDED.updated_by,
  updated_at      = now();
`,
  },
  {
    db: 'motor',
    name: '05 Previous insurer (ACKO)',
    sql: `
INSERT INTO insurer_previous_insurer
  (id, g_insurer_id, g_prev_ins_id, code, prev_insurer_name, business_type,
   is_active, is_deleted, created_by, updated_by, created_at, updated_at)
VALUES
  ('29ff7b6f-d781-5150-9b1c-69962c012750',        -- uuid5(G, 'insurer_previous_insurer:ACKO|tp')
   '6c9f2bdb-d891-48d1-ab63-3ae95acdcca9',
   '4cfe0fd9-fa44-43b7-be7e-830a20a66db7',
   'ACKO', 'ACKO GENERAL INSURANCE', 'tp'::"BusinessType",
   true, false, 'system', 'system', now(), now())
ON CONFLICT (id) DO UPDATE SET
  g_insurer_id      = EXCLUDED.g_insurer_id,
  g_prev_ins_id     = EXCLUDED.g_prev_ins_id,
  code              = EXCLUDED.code,
  prev_insurer_name = EXCLUDED.prev_insurer_name,
  business_type     = EXCLUDED.business_type,
  is_active         = EXCLUDED.is_active,
  is_deleted        = EXCLUDED.is_deleted,
  updated_by        = EXCLUDED.updated_by,
  updated_at        = now();
`,
  },
  {
    db: 'motor',
    name: '06 Previous insurer -> rollover',
    sql: `
  UPDATE insurer_previous_insurer
SET business_type = 'rollover'::"BusinessType",
    code = 'ACKO',
    prev_insurer_name = 'ACKO GENERAL INSURANCE',
    is_active = true,
    is_deleted = false,
    updated_at = now()
WHERE g_insurer_id = '6c9f2bdb-d891-48d1-ab63-3ae95acdcca9'
  AND g_prev_ins_id = '4cfe0fd9-fa44-43b7-be7e-830a20a66db7';
`,
  },
  {
    db: 'motor',
    name: '07 KV client type + New Business',
    sql: `
INSERT INTO insurer_key_value_store
  (id, g_insurer_id, category_id, base_kvs_id, code, key_name, parent_key_id,
   is_active, is_deleted, created_by, updated_by, created_at, updated_at)
VALUES
  -- Client Type: Individual -> PERSON
  ('92218c07-1437-55a3-b1b0-0ea160373660',        -- uuid5(G,'insurer_key_value_store:client_type:Individual')
   '6c9f2bdb-d891-48d1-ab63-3ae95acdcca9',
   'e9860ebf-deaf-4c6f-bba5-58730f505f81',        -- insurer category "Client Type" (CT_01)
   '6d2f9c4e-1b7a-4c90-8e53-2f6a1d9b7432',        -- general "Client Type" = Individual
   'PERSON', 'Individual', NULL,
   true, false, 'system', 'system', now(), now()),
  -- Client Type: Corporate -> BUSINESS
  ('2196fa3a-1f98-50c5-bb36-c6bc128b6a8d',        -- uuid5(G,'insurer_key_value_store:client_type:Corporate')
   '6c9f2bdb-d891-48d1-ab63-3ae95acdcca9',
   'e9860ebf-deaf-4c6f-bba5-58730f505f81',
   '6d2f9c4e-1b7a-4c90-8e53-2f6a1d9b7435',        -- general "Client Type" = Corporate
   'BUSINESS', 'Corporate', NULL,
   true, false, 'system', 'system', now(), now()),
  -- Business Type: New Business
  ('c0d486dc-3a23-5fb1-b2e4-8059806a3937',        -- uuid5(G,'insurer_key_value_store:business_type:New Business')
   '6c9f2bdb-d891-48d1-ab63-3ae95acdcca9',
   '95643ed5-b925-4c08-a415-ec8ba4927899',        -- insurer category "Business Type" (IN_BU_TY_001)
   'rc555555-eeee-4eee-5eee-000000001406',        -- motor_key_value_store.id = New Business
   'New Business', 'New Business', NULL,          -- code = exact string Kotak expects
   true, false, 'system', 'system', now(), now())
ON CONFLICT (id) DO UPDATE SET
  g_insurer_id = EXCLUDED.g_insurer_id,
  category_id  = EXCLUDED.category_id,
  base_kvs_id  = EXCLUDED.base_kvs_id,
  code         = EXCLUDED.code,
  key_name     = EXCLUDED.key_name,
  is_active    = EXCLUDED.is_active,
  is_deleted   = EXCLUDED.is_deleted,
  updated_by   = EXCLUDED.updated_by,
  updated_at   = now();
`,
  },
  {
    db: 'motor',
    name: '08 Insurer add-ons + add-on map',
    sql: `
INSERT INTO insurer_addon
  (id, g_insurer_id, g_addon_id, name, code, config,
   is_active, is_deleted, created_by, updated_by, created_at, updated_at)
VALUES
  ('aa02d373-a72a-5166-a274-5a13430b6b51', '6c9f2bdb-d891-48d1-ab63-3ae95acdcca9', 'fbbb186b-60d5-4348-a744-1abb5af3e076', 'Zero Depreciation', 'DEP', '{"params": [{"paramId": "No of Claims", "paramValue": "2"}, {"paramId": "Prev Policy Has ZD", "paramValue": "yes"}]}'::jsonb, true, false, 'system', 'system', now(), now()),
  ('6acce802-453c-585c-b558-4261928b604d', '6c9f2bdb-d891-48d1-ab63-3ae95acdcca9', 'aeae1ec1-1351-4e5e-bc2c-b5b1dced5ee6', 'Tyre', 'TYR', NULL, true, false, 'system', 'system', now(), now()),
  ('1af4e65a-14e5-5ac5-b364-553ff3e93e32', '6c9f2bdb-d891-48d1-ab63-3ae95acdcca9', '7db0a527-7e6a-4a05-87c6-b36383169ec7', 'Consumable Cover', 'CON', NULL, true, false, 'system', 'system', now(), now()),
  ('e87374f0-bd2d-571c-bf92-d658f7a85cb0', '6c9f2bdb-d891-48d1-ab63-3ae95acdcca9', '14167dd3-748a-4473-89f7-437e91e05388', 'Loss of Personal Belongings', 'LOP', NULL, true, false, 'system', 'system', now(), now()),
  ('37c8764b-3b2d-54b9-94a1-b3ed37735876', '6c9f2bdb-d891-48d1-ab63-3ae95acdcca9', '7c2088a4-899a-4632-b0ce-7a4bab1ba1c9', 'RoadSide Assistance', 'RSA', NULL, true, false, 'system', 'system', now(), now()),
  ('355c9a86-1513-5365-9963-46397508eb7d', '6c9f2bdb-d891-48d1-ab63-3ae95acdcca9', '67ab28e6-97c5-42c2-912c-23eb7a349388', 'Engine Protector', 'EP', NULL, true, false, 'system', 'system', now(), now()),
  ('633f233e-3769-506f-8cd5-eccdca7f5571', '6c9f2bdb-d891-48d1-ab63-3ae95acdcca9', 'd3c324cc-909a-40cc-b41c-c9b1d25c31f6', 'Return To Invoice', 'RTI', NULL, true, false, 'system', 'system', now(), now()),
  ('5c954b85-9013-5320-b120-08b7c62b22b8', '6c9f2bdb-d891-48d1-ab63-3ae95acdcca9', '9da02772-55cd-4ca9-8dd2-c0cb63db8b00', 'Key Replacement', 'KP', NULL, true, false, 'system', 'system', now(), now())
ON CONFLICT (id) DO UPDATE SET
  g_insurer_id = EXCLUDED.g_insurer_id, g_addon_id = EXCLUDED.g_addon_id,
  name = EXCLUDED.name, code = EXCLUDED.code, config = EXCLUDED.config,
  is_active = EXCLUDED.is_active, is_deleted = EXCLUDED.is_deleted,
  updated_by = EXCLUDED.updated_by, updated_at = now();

INSERT INTO insurer_addon_map
  (id, g_product_id, g_sub_product_id, g_policy_type_id, i_addon_id, i_plan_variant_id,
   is_active, is_deleted, created_by, updated_by, created_at, updated_at)
VALUES
  ('3d55e361-951e-508e-894d-8484cee63ca1', '683ce302-7eae-404c-ae21-21059d07a283', NULL, '1a0f3c10-1a1a-4f01-9a11-001a2b3c1011', 'aa02d373-a72a-5166-a274-5a13430b6b51', NULL, true, false, 'system', 'system', now(), now()),
  ('86696ac0-5567-5a65-90b0-2ba42f7eba35', '683ce302-7eae-404c-ae21-21059d07a283', NULL, 'bc3b72e0-1362-4ae6-abda-0e8419738a45', 'aa02d373-a72a-5166-a274-5a13430b6b51', NULL, true, false, 'system', 'system', now(), now()),
  ('ac7ee609-1cf4-5a4b-af26-77947627a234', '683ce302-7eae-404c-ae21-21059d07a283', NULL, '1a0f3c10-1a1a-4f01-9a11-001a2b3c1011', '6acce802-453c-585c-b558-4261928b604d', NULL, true, false, 'system', 'system', now(), now()),
  ('cfe07f35-5d84-50fe-978b-a5fd54e08bef', '683ce302-7eae-404c-ae21-21059d07a283', NULL, 'bc3b72e0-1362-4ae6-abda-0e8419738a45', '6acce802-453c-585c-b558-4261928b604d', NULL, true, false, 'system', 'system', now(), now()),
  ('0507f633-d1b3-56d5-9b9f-6e583a90fa40', '683ce302-7eae-404c-ae21-21059d07a283', NULL, '1a0f3c10-1a1a-4f01-9a11-001a2b3c1011', '1af4e65a-14e5-5ac5-b364-553ff3e93e32', NULL, true, false, 'system', 'system', now(), now()),
  ('30583347-2543-5c5c-8cd6-eb366433fa6a', '683ce302-7eae-404c-ae21-21059d07a283', NULL, 'bc3b72e0-1362-4ae6-abda-0e8419738a45', '1af4e65a-14e5-5ac5-b364-553ff3e93e32', NULL, true, false, 'system', 'system', now(), now()),
  ('4c3149b4-9ee0-5965-b1ba-453da5b2f369', '683ce302-7eae-404c-ae21-21059d07a283', NULL, '1a0f3c10-1a1a-4f01-9a11-001a2b3c1011', 'e87374f0-bd2d-571c-bf92-d658f7a85cb0', NULL, true, false, 'system', 'system', now(), now()),
  ('b998675a-3174-5e17-a792-df360d78db6c', '683ce302-7eae-404c-ae21-21059d07a283', NULL, 'bc3b72e0-1362-4ae6-abda-0e8419738a45', 'e87374f0-bd2d-571c-bf92-d658f7a85cb0', NULL, true, false, 'system', 'system', now(), now()),
  ('10fc1401-e422-5c2c-a9bb-8df13a6f4f5a', '683ce302-7eae-404c-ae21-21059d07a283', NULL, '1a0f3c10-1a1a-4f01-9a11-001a2b3c1011', '37c8764b-3b2d-54b9-94a1-b3ed37735876', NULL, true, false, 'system', 'system', now(), now()),
  ('0fc22359-d2d7-5df8-a672-c9bddcb5fb4d', '683ce302-7eae-404c-ae21-21059d07a283', NULL, 'bc3b72e0-1362-4ae6-abda-0e8419738a45', '37c8764b-3b2d-54b9-94a1-b3ed37735876', NULL, true, false, 'system', 'system', now(), now()),
  ('d469e700-b88a-5add-9bcf-c2988b2c7ad3', '683ce302-7eae-404c-ae21-21059d07a283', NULL, '1a0f3c10-1a1a-4f01-9a11-001a2b3c1011', '355c9a86-1513-5365-9963-46397508eb7d', NULL, true, false, 'system', 'system', now(), now()),
  ('26d857e3-8a74-50c9-ba29-ff6e32fb05c5', '683ce302-7eae-404c-ae21-21059d07a283', NULL, 'bc3b72e0-1362-4ae6-abda-0e8419738a45', '355c9a86-1513-5365-9963-46397508eb7d', NULL, true, false, 'system', 'system', now(), now()),
  ('3e665b8d-b471-5d6a-a151-a688f8f683fa', '683ce302-7eae-404c-ae21-21059d07a283', NULL, '1a0f3c10-1a1a-4f01-9a11-001a2b3c1011', '633f233e-3769-506f-8cd5-eccdca7f5571', NULL, true, false, 'system', 'system', now(), now()),
  ('4ab4739b-b18e-5258-a8b7-515c88fdafef', '683ce302-7eae-404c-ae21-21059d07a283', NULL, 'bc3b72e0-1362-4ae6-abda-0e8419738a45', '633f233e-3769-506f-8cd5-eccdca7f5571', NULL, true, false, 'system', 'system', now(), now()),
  ('efe5698d-3629-55ec-8669-11d0c52cb11f', '683ce302-7eae-404c-ae21-21059d07a283', NULL, '1a0f3c10-1a1a-4f01-9a11-001a2b3c1011', '5c954b85-9013-5320-b120-08b7c62b22b8', NULL, true, false, 'system', 'system', now(), now()),
  ('a9f76315-fedf-5ba5-8d17-1fb7a1f2f859', '683ce302-7eae-404c-ae21-21059d07a283', NULL, 'bc3b72e0-1362-4ae6-abda-0e8419738a45', '5c954b85-9013-5320-b120-08b7c62b22b8', NULL, true, false, 'system', 'system', now(), now())
ON CONFLICT (id) DO UPDATE SET
  g_policy_type_id = EXCLUDED.g_policy_type_id, i_addon_id = EXCLUDED.i_addon_id,
  is_active = EXCLUDED.is_active, is_deleted = EXCLUDED.is_deleted,
  updated_by = EXCLUDED.updated_by, updated_at = now();
`,
  },
  {
    db: 'motor',
    name: '09 Country/State/District/City + RTO MH01',
    sql: `
INSERT INTO insurer_country (id, g_insurer_id, g_country_id, code, name, country_code, is_active, is_deleted, created_by, updated_by, created_at, updated_at) VALUES
 ('kotak-icountry-in','6c9f2bdb-d891-48d1-ab63-3ae95acdcca9','0a99a2ad-1ed2-4b23-bfff-84dbf8c68928','IN','India','IN',true,false,'system','system',now(),now())
ON CONFLICT (id) DO NOTHING;

INSERT INTO insurer_state (id, g_insurer_id, g_state_id, code, name, state_code, i_country_id, is_active, is_deleted, created_by, updated_by, created_at, updated_at) VALUES
 ('kotak-istate-mh','6c9f2bdb-d891-48d1-ab63-3ae95acdcca9','2e8dd4c6-cc6f-4c73-bc17-77ad7c831fcb','MH','Maharashtra','MH','kotak-icountry-in',true,false,'system','system',now(),now())
ON CONFLICT (id) DO NOTHING;

INSERT INTO insurer_district (id, g_insurer_id, g_district_id, code, name, i_state_id, is_active, is_deleted, created_by, updated_by, created_at, updated_at) VALUES
 ('kotak-idistrict-mh01','6c9f2bdb-d891-48d1-ab63-3ae95acdcca9','dist-z1gf08ja-a7w82mfk','MH','Mh01','kotak-istate-mh',true,false,'system','system',now(),now())
ON CONFLICT (id) DO NOTHING;

INSERT INTO insurer_city (id, g_insurer_id, g_city_id, code, name, i_district_id, is_active, is_deleted, created_by, updated_by, created_at, updated_at) VALUES
 ('kotak-icity-mh01','6c9f2bdb-d891-48d1-ab63-3ae95acdcca9','city-506gor7y-xhfa3uxa','MH','Mh01','kotak-idistrict-mh01',true,false,'system','system',now(),now())
ON CONFLICT (id) DO NOTHING;

-- RTO MH01 -> Kotak code 21170 (same as your insert, now with a city)
INSERT INTO insurer_rto (id, g_insurer_id, m_rto_id, code, rto_code, rto_name,
   i_rto_region_id, i_rto_zone_id, i_city_id, is_active, is_deleted, created_by, updated_by, created_at, updated_at)
VALUES ('ff0b88b2-d218-5328-8e95-d099250c198e','6c9f2bdb-d891-48d1-ab63-3ae95acdcca9','rto-mh01-g3ew0bkt97-9',
   '21170','MH01','MUMBAI', NULL, NULL, 'kotak-icity-mh01', true,false,'system','system',now(),now())
ON CONFLICT (id) DO UPDATE SET i_city_id = EXCLUDED.i_city_id, code = EXCLUDED.code, rto_code = EXCLUDED.rto_code,
   is_deleted = false, updated_at = now();
`,
  },
  {
    db: 'motor',
    name: '10 KV Roll Over + NCB',
    sql: `
INSERT INTO insurer_key_value_store
  (id, g_insurer_id, category_id, base_kvs_id, code, key_name, parent_key_id,
   is_active, is_deleted, created_by, updated_by, created_at, updated_at)
VALUES
  (md5('kotak-bt-rollover')::uuid::text, '6c9f2bdb-d891-48d1-ab63-3ae95acdcca9', '95643ed5-b925-4c08-a415-ec8ba4927899', 'rc555555-eeee-4eee-5eee-000000001407', 'Roll Over', 'Roll Over', NULL, true, false, 'system', 'system', now(), now()),
  (md5('kotak-ncb-0')::uuid::text,  '6c9f2bdb-d891-48d1-ab63-3ae95acdcca9', '9e0ca299-7275-4d06-a369-bf4cf03f5677', '984bdeec-2606-494b-8357-790a470e2cdc', '0',  '0%',  NULL, true, false, 'system', 'system', now(), now()),
  (md5('kotak-ncb-20')::uuid::text, '6c9f2bdb-d891-48d1-ab63-3ae95acdcca9', '9e0ca299-7275-4d06-a369-bf4cf03f5677', 'a7b8c9d0-e1f2-4ad7-b4c5-6d7e8f901009', '20', '20%', NULL, true, false, 'system', 'system', now(), now()),
  (md5('kotak-ncb-25')::uuid::text, '6c9f2bdb-d891-48d1-ab63-3ae95acdcca9', '9e0ca299-7275-4d06-a369-bf4cf03f5677', 'a7b8c9d0-e1f2-4ad7-b4c5-6d7e8f901010', '25', '25%', NULL, true, false, 'system', 'system', now(), now()),
  (md5('kotak-ncb-35')::uuid::text, '6c9f2bdb-d891-48d1-ab63-3ae95acdcca9', '9e0ca299-7275-4d06-a369-bf4cf03f5677', 'a7b8c9d0-e1f2-4ad7-b4c5-6d7e8f901011', '35', '35%', NULL, true, false, 'system', 'system', now(), now()),
  (md5('kotak-ncb-45')::uuid::text, '6c9f2bdb-d891-48d1-ab63-3ae95acdcca9', '9e0ca299-7275-4d06-a369-bf4cf03f5677', 'a7b8c9d0-e1f2-4ad7-b4c5-6d7e8f901012', '45', '45%', NULL, true, false, 'system', 'system', now(), now()),
  (md5('kotak-ncb-50')::uuid::text, '6c9f2bdb-d891-48d1-ab63-3ae95acdcca9', '9e0ca299-7275-4d06-a369-bf4cf03f5677', 'a7b8c9d0-e1f2-4ad7-b4c5-6d7e8f901013', '50', '50%', NULL, true, false, 'system', 'system', now(), now())
ON CONFLICT (id) DO UPDATE SET
  code = EXCLUDED.code, key_name = EXCLUDED.key_name, base_kvs_id = EXCLUDED.base_kvs_id,
  is_active = true, is_deleted = false, updated_at = now();
`,
  },
  {
    db: 'motor',
    name: '11 KV policy type SATP',
    sql: `
INSERT INTO insurer_key_value_store
  (id, g_insurer_id, category_id, base_kvs_id, code, key_name, parent_key_id,
   is_active, is_deleted, created_by, updated_by, created_at, updated_at)
SELECT md5('kotak-policytype-satp')::uuid::text,
       '6c9f2bdb-d891-48d1-ab63-3ae95acdcca9',
       'b5567bc5-850e-43c1-b550-b36f9cae421d',
       'a10b1c21-1111-4a11-9b11-001122334401',
       'TP Only', 'SATP', NULL,
       true, false, 'system', 'system', now(), now()
WHERE EXISTS (SELECT 1 FROM insurer_key_value_category
              WHERE id = 'b5567bc5-850e-43c1-b550-b36f9cae421d')
ON CONFLICT (id) DO UPDATE SET
  code = EXCLUDED.code, key_name = EXCLUDED.key_name, base_kvs_id = EXCLUDED.base_kvs_id,
  is_active = true, is_deleted = false, updated_at = now();
`,
  },
  {
    db: 'api',
    name: '20 insurer_registry',
    sql: `
INSERT INTO insurer_registry
  (id, g_insurer_id, last_checked_at,
   is_active, is_deleted, created_by, updated_by, created_at, updated_at)
VALUES
  ('bf55a922-22dc-5b90-af92-1065751d059a',        -- uuid5(G,'insurer_registry:kotak')
   '6c9f2bdb-d891-48d1-ab63-3ae95acdcca9',        -- Kotak gInsurerId
   NULL,
   true, false, 'system', 'system', now(), now())
ON CONFLICT (id) DO UPDATE SET
  g_insurer_id = EXCLUDED.g_insurer_id,
  is_active    = EXCLUDED.is_active,
  is_deleted   = EXCLUDED.is_deleted,
  updated_by   = EXCLUDED.updated_by,
  updated_at   = now();
`,
  },
  {
    db: 'api',
    name: '21 insurer_product_registry',
    sql: `
INSERT INTO insurer_product_registry
  (id, i_registry_id, g_lob_id, g_product_id, g_sub_product_id, g_vehicle_category_id,
   is_active, is_deleted, created_by, updated_by, created_at, updated_at)
VALUES
  ('4f604b64-7c2e-510b-8083-54061ff0b36d',        -- uuid5(G,'insurer_product_registry:motor-4w')
   'bf55a922-22dc-5b90-af92-1065751d059a',        -- insurer_registry.id from step 1
   '38b941f6-0d75-494b-9582-f47dfa96ab20',        -- LOB (same as your other motor insurers)
   '683ce302-7eae-404c-ae21-21059d07a283',        -- Product = Motor
   '8acf3faf-2860-45a1-83ce-f11624efea9f',        -- Sub-product = 4-wheeler (same id as motor_make category)
   NULL,
   true, false, 'system', 'system', now(), now())
ON CONFLICT (id) DO UPDATE SET
  i_registry_id    = EXCLUDED.i_registry_id,
  g_lob_id         = EXCLUDED.g_lob_id,
  g_product_id     = EXCLUDED.g_product_id,
  g_sub_product_id = EXCLUDED.g_sub_product_id,
  is_active        = EXCLUDED.is_active,
  is_deleted       = EXCLUDED.is_deleted,
  updated_by       = EXCLUDED.updated_by,
  updated_at       = now();
`,
  },
  {
    db: 'api',
    name: '22 insurer_product_registry_env',
    sql: `
INSERT INTO insurer_product_registry_env
  (id, insurer_product_registry_id, environment_id, integration_status_id, onboarded_at, notes,
   is_active, is_deleted, created_by, updated_by, created_at, updated_at)
VALUES
  ('098daee2-d689-5cce-9d98-9b928518410a',        -- uuid5(G,'insurer_product_registry_env:motor-4w:UAT')
   '4f604b64-7c2e-510b-8083-54061ff0b36d',        -- insurer_product_registry.id from step 2
   '1f61604e-26d2-41ad-806f-41361b4f4cc5',        -- Environment = UAT
   'e4ed1beb-2baf-4ce1-9d63-0610f063281c',        -- Integration status = In Progress
   NULL, 'Kotak productCode 1063 (1+3 bundle), new business',
   true, false, 'system', 'system', now(), now())
ON CONFLICT (id) DO UPDATE SET
  insurer_product_registry_id = EXCLUDED.insurer_product_registry_id,
  environment_id              = EXCLUDED.environment_id,
  integration_status_id       = EXCLUDED.integration_status_id,
  notes                       = EXCLUDED.notes,
  is_active                   = EXCLUDED.is_active,
  is_deleted                  = EXCLUDED.is_deleted,
  updated_by                  = EXCLUDED.updated_by,
  updated_at                  = now();
`,
  },
  {
    db: 'api',
    name: '23 api_registry',
    sql: `
INSERT INTO api_registry
  (id, i_registry_id, name, code, g_product_id, g_sub_product_id, variant_id, description, api_status_id,
   is_active, is_deleted, created_by, updated_by, created_at, updated_at)
VALUES
  ('7a78d287-42d6-5104-8728-90c44b305834',        -- uuid5(G,'api_registry:KOTAK_QUOTE')
   'bf55a922-22dc-5b90-af92-1065751d059a',        -- insurer_registry.id
   'Kotak Motor Quote', 'KOTAK_QUOTE',
   '683ce302-7eae-404c-ae21-21059d07a283',        -- Product = Motor (sub-product left NULL, like your other motor APIs)
   NULL, NULL,
   'Kotak four-wheeler offers API (productCode 1063, new business)',
   'a46a7b1c-e5b9-49ca-9832-08da7c80574b',        -- API status = Active
   true, false, 'system', 'system', now(), now())
ON CONFLICT (id) DO UPDATE SET
  i_registry_id = EXCLUDED.i_registry_id,
  name          = EXCLUDED.name,
  code          = EXCLUDED.code,
  g_product_id  = EXCLUDED.g_product_id,
  description   = EXCLUDED.description,
  api_status_id = EXCLUDED.api_status_id,
  is_active     = EXCLUDED.is_active,
  is_deleted    = EXCLUDED.is_deleted,
  updated_by    = EXCLUDED.updated_by,
  updated_at    = now();
`,
  },
  {
    db: 'api',
    name: '24 api_endpoints (OAuth2 auth_config)',
    sql: `
INSERT INTO api_endpoints
 (id, api_registry_id, environment_id, endpoint_url, protocol_id, auth_type_id, auth_config, timeout_ms,
  is_active, is_deleted, created_by, updated_by, created_at, updated_at)
VALUES
 ('7cceb9fd-411a-5fb7-856b-df2ad90fa10c',
  '7a78d287-42d6-5104-8728-90c44b305834',
  '1f61604e-26d2-41ad-806f-41361b4f4cc5',
  'https://api.edge-nonprod.zurichkotak.com/zin/apdn/e/partner/uat/api/in/motor/four-wheeler/offers',
  '8a63859b-d0d1-4ae9-a35a-8441cf5d3406',
  '47c63b24-4ffb-47fb-a562-9d2b0cce6041',
  $\${
    "tokenSource": "OAUTH2",
    "tokenUrl": "https://api.edge-nonprod.zurichkotak.com/zin/apdn/e/in-auth-service/uat/api/oauth2/token",
    "method": "POST",
    "headers": {"Content-Type": "application/x-www-form-urlencoded"},
    "authMode": "BASIC",
    "basicToken": "Y2U5NzBiMmUyOGJiNGI1NDliNDRkMDZlZjAwZDczNDM6QWRFMTc2QWExYkQ0NEExNkJDOTBFRTMyREFBQjFiNTQ=",
    "grantType": "client_credentials",
    "body": {"grant_type": "client_credentials",
             "client_id": "79th7etoakht3h84jm50fp5j4i",
             "client_secret": "1ki0358t6vvr9i0v695ocjeksao0e4ae7rc0jo73mjufu23ldjsm"},
    "tokenPath": "access_token",
    "expiresInPath": "expires_in",
    "headerName": "X-Z-Auth-Token",
    "scheme": ""
  }$$::jsonb,
  30000, true, false, 'system', 'system', now(), now())
ON CONFLICT (id) DO UPDATE SET auth_config = EXCLUDED.auth_config, endpoint_url = EXCLUDED.endpoint_url, updated_at = now();
`,
  },
  {
    db: 'api',
    name: '25 request schema',
    sql: `
INSERT INTO schemas
  (id, name, g_product_id, g_sub_product_id, api_category_id, schema_type_id, version,
   json_schema, compatibility_mode_id, effective_from, effective_to,
   is_active, is_deleted, created_by, updated_by, created_at, updated_at)
VALUES
  ('2b2f17e6-1444-531b-94bd-dccd545cbeaf',        -- uuid5(G,'schema:KOTAK_QUOTE_REQ')
   'KOTAK_QUOTE_REQ',
   '683ce302-7eae-404c-ae21-21059d07a283',        -- Product = Motor
   NULL,                                          -- sub-product NULL, like your other motor schemas
   'd283fa5d-2809-498a-8f13-d92085ff8288',        -- API category = Quote
   '17af23e2-7c41-4cec-8457-5a4c3b991dbb',        -- schema type used by all existing request schemas
   '1.0',
   $json$
{
  "type": "object",
  "title": "KOTAK_QUOTE_REQUEST",
  "required": ["productCode","policyType","partner","agents","policyHolder","product","plan"],
  "properties": {
    "productCode": {"type":"string"},
    "extQuoteId": {"type":"string"},
    "campaign": {"type":"object","properties":{"campaignCode":{"type":"string"}}},
    "partner": {"type":"object","properties":{"partnerCode":{"type":"string"}},"required":["partnerCode"]},
    "agents": {"type":"array","items":{"type":"object","properties":{"agentNumber":{"type":"string"}},"required":["agentNumber"]}},
    "policyType": {"type":"string"},
    "policyHolder": {"type":"object","properties":{
        "policyHolderType":{"type":"string"},
        "address":{"type":"object","properties":{"postalCode":{"type":"string"}}}},
      "required":["policyHolderType"]},
    "product": {"type":"object","properties":{
        "businessType":{"type":"string"}, "idvType":{"type":"string"},
        "make":{"type":"string"}, "makeName":{"type":"string"},
        "model":{"type":"string"}, "modelName":{"type":"string"},
        "variant":{"type":"string"}, "variantName":{"type":"string"},
        "regNumber":{"type":"string"},
        "registrationDate":{"type":"string","format":"date"},
        "rtoCode":{"type":"string"}, "yearOfManufacture":{"type":"string"},
        "sumInsured":{"type":"number"}, "noOfPastClaims":{"type":"number"},
        "prevPolicy":{"type":"object","properties":{
            "policyType":{"type":"string"}, "insurerName":{"type":"string"},
            "policyNumber":{"type":"string"},
            "expiryDate":{"type":"string","format":"date"},
            "noClaimBonus":{"type":"number"}}}},
      "required":["businessType","make","variant","rtoCode","registrationDate"]},
    "plan": {"type":"object","properties":{
        "addOns":{"type":"array","items":{"type":"object","properties":{
            "addOnCode":{"type":"string"},
            "params":{"type":"array","items":{"type":"object","properties":{
                "paramId":{"type":"string"},"paramValue":{"type":"string"}}}}},
          "required":["addOnCode"]}},
        "coverages":{"type":"array","items":{"type":"object","properties":{
            "coverageCode":{"type":"string"},
            "params":{"type":"array","items":{"type":"object","properties":{
                "paramId":{"type":"string"},"paramValue":{"type":"string"}}}},
            "risks":{"type":"array","items":{"type":"object","properties":{"limit":{"type":"number"}}}}},
          "required":["coverageCode"]}}}}
  }
}
$json$::jsonb,
   NULL, now(), NULL,
   true, false, 'system', 'system', now(), now())
ON CONFLICT (id) DO UPDATE SET
  name            = EXCLUDED.name,
  g_product_id    = EXCLUDED.g_product_id,
  api_category_id = EXCLUDED.api_category_id,
  schema_type_id  = EXCLUDED.schema_type_id,
  version         = EXCLUDED.version,
  json_schema     = EXCLUDED.json_schema,
  is_active       = EXCLUDED.is_active,
  is_deleted      = EXCLUDED.is_deleted,
  updated_by      = EXCLUDED.updated_by,
  updated_at      = now();
`,
  },
  {
    db: 'api',
    name: '26 api_operations',
    sql: `
INSERT INTO api_operations
  (id, api_registry_id, api_endpoint_id, operation_code, api_category_id,
   protocol_id, http_method_id, path_template,
   request_schema_id, response_schema_id, headers_config, version,
   requires_encryption, is_active, is_deleted,
   created_by, updated_by, created_at, updated_at)
VALUES
  ('38a41e48-a489-5a79-bfa5-e729570f4e1b',
   '7a78d287-42d6-5104-8728-90c44b305834',
   '7cceb9fd-411a-5fb7-856b-df2ad90fa10c',
   'KOTAK_GET_QUOTE',
   'd283fa5d-2809-498a-8f13-d92085ff8288',
   '8a63859b-d0d1-4ae9-a35a-8441cf5d3406',
   'e7c274fe-8eaf-4e16-a6cf-7f5353749b3f',
   NULL,
   (SELECT id FROM schemas WHERE id = '2b2f17e6-1444-531b-94bd-dccd545cbeaf'),
   NULL,
   $\${
     "Content-Type": "application/json",
     "x-z-country": "IN",
     "x-z-source-system": "PORTAL-SIT",
     "x-z-product": "Motor",
     "x-z-system": "IN",
     "x-z-request-id": "{{uuid}}",
     "partnerCode": "3224530000",
     "agentNumber": "3224530000",
     "Authorization": "Basic Y2U5NzBiMmUyOGJiNGI1NDliNDRkMDZlZjAwZDczNDM6QWRFMTc2QWExYkQ0NEExNkJDOTBFRTMyREFBQjFiNTQ="
   }$$::jsonb,
   '1.0', false, true, false, 'system', 'system', now(), now())
ON CONFLICT (id) DO UPDATE SET
  api_endpoint_id   = EXCLUDED.api_endpoint_id,
  operation_code    = EXCLUDED.operation_code,
  headers_config    = EXCLUDED.headers_config,
  request_schema_id = EXCLUDED.request_schema_id,
  is_active = true, is_deleted = false, updated_at = now();
`,
  },
  {
    db: 'api',
    name: '27 request mappings (base)',
    sql: `
INSERT INTO field_mappings
  (id, field_id, i_registry_id, api_category_id, external_field_path, data_direction_id,
   transform_fn_id, is_external_only_field, mapping_config,
   is_array_mapping, array_depth, version, is_active, is_deleted,
   created_by, updated_by, created_at, updated_at)
VALUES
  ('9f2600ea-885d-5a3e-8f80-15bfd04721c6', NULL, 'bf55a922-22dc-5b90-af92-1065751d059a', 'd283fa5d-2809-498a-8f13-d92085ff8288', 'productCode', '17af23e2-7c41-4cec-8457-5a4c3b991dbb', NULL, false,
   '{"sourceType": "STATIC_VALUE", "value": "1063"}'::jsonb,
   false, 0, '1.0', true, false, 'system', 'system', now(), now()),
  ('53e375cd-50d1-538a-8732-71cfa3a093f7', NULL, 'bf55a922-22dc-5b90-af92-1065751d059a', 'd283fa5d-2809-498a-8f13-d92085ff8288', 'extQuoteId', '17af23e2-7c41-4cec-8457-5a4c3b991dbb', NULL, false,
   '{"sourceType": "STATIC_VALUE", "value": ""}'::jsonb,
   false, 0, '1.0', true, false, 'system', 'system', now(), now()),
  ('9fbe57aa-8a6e-5fbc-a7a2-d1daad886815', NULL, 'bf55a922-22dc-5b90-af92-1065751d059a', 'd283fa5d-2809-498a-8f13-d92085ff8288', 'campaign.campaignCode', '17af23e2-7c41-4cec-8457-5a4c3b991dbb', NULL, false,
   '{"sourceType": "STATIC_VALUE", "value": ""}'::jsonb,
   false, 0, '1.0', true, false, 'system', 'system', now(), now()),
  ('4a30e085-0e90-59ff-85e6-13872055e8a3', NULL, 'bf55a922-22dc-5b90-af92-1065751d059a', 'd283fa5d-2809-498a-8f13-d92085ff8288', 'partner.partnerCode', '17af23e2-7c41-4cec-8457-5a4c3b991dbb', NULL, false,
   '{"sourceType": "STATIC_VALUE", "value": "3224530000"}'::jsonb,
   false, 0, '1.0', true, false, 'system', 'system', now(), now()),
  ('cd11dcf5-0ccb-5a46-ac40-7bc253e5d02d', NULL, 'bf55a922-22dc-5b90-af92-1065751d059a', 'd283fa5d-2809-498a-8f13-d92085ff8288', 'agents[0].agentNumber', '17af23e2-7c41-4cec-8457-5a4c3b991dbb', NULL, false,
   '{"sourceType": "STATIC_VALUE", "value": "3224530000"}'::jsonb,
   false, 0, '1.0', true, false, 'system', 'system', now(), now()),
  ('d68e024e-bf3d-5c3c-9a33-4a633d552ce7', NULL, 'bf55a922-22dc-5b90-af92-1065751d059a', 'd283fa5d-2809-498a-8f13-d92085ff8288', 'policyType', '17af23e2-7c41-4cec-8457-5a4c3b991dbb', NULL, false,
   '{"sourceType": "STATIC_VALUE", "value": "Comprehensive"}'::jsonb,
   false, 0, '1.0', true, false, 'system', 'system', now(), now()),
  ('673cf2ba-fbad-58ee-95d6-e9b02853d831', NULL, 'bf55a922-22dc-5b90-af92-1065751d059a', 'd283fa5d-2809-498a-8f13-d92085ff8288', 'policyHolder.policyHolderType', '17af23e2-7c41-4cec-8457-5a4c3b991dbb', NULL, false,
   '{"sourceType": "MASTER_TABLE_LOOKUP", "resolver": {"type": "GRPC", "method": "GetInsurerKeyValueByPolicy", "params": ["clientId", "gInsurerId"], "service": "motor_insurer", "payloadKeys": {"clientId": "baseKvsId", "gInsurerId": "gInsurerId"}, "responseKey": "code", "default": "PERSON"}}'::jsonb,
   false, 0, '1.0', true, false, 'system', 'system', now(), now()),
  ('31086e11-0b63-501c-a0ef-a7889df65940', NULL, 'bf55a922-22dc-5b90-af92-1065751d059a', 'd283fa5d-2809-498a-8f13-d92085ff8288', 'policyHolder.address.postalCode', '17af23e2-7c41-4cec-8457-5a4c3b991dbb', NULL, false,
   '{"sourceType": "USER_INPUT", "sourcePath": "pincode", "default": "400002"}'::jsonb,
   false, 0, '1.0', true, false, 'system', 'system', now(), now()),
  ('3fbeeb0d-8c57-5969-8071-de3f07156229', NULL, 'bf55a922-22dc-5b90-af92-1065751d059a', 'd283fa5d-2809-498a-8f13-d92085ff8288', 'product.businessType', '17af23e2-7c41-4cec-8457-5a4c3b991dbb', NULL, false,
   '{"sourceType": "MASTER_TABLE_LOOKUP", "resolver": {"type": "GRPC", "method": "GetInsurerKeyValueByPolicy", "params": ["businessTypeId", "gInsurerId"], "service": "motor_insurer", "payloadKeys": {"businessTypeId": "baseKvsId", "gInsurerId": "gInsurerId"}, "responseKey": "code"}}'::jsonb,
   false, 0, '1.0', true, false, 'system', 'system', now(), now()),
  ('f8b0e7ad-6faf-5ae5-8ff6-aa46e568d33c', NULL, 'bf55a922-22dc-5b90-af92-1065751d059a', 'd283fa5d-2809-498a-8f13-d92085ff8288', 'product.idvType', '17af23e2-7c41-4cec-8457-5a4c3b991dbb', NULL, false,
   '{"sourceType": "STATIC_VALUE", "value": ""}'::jsonb,
   false, 0, '1.0', true, false, 'system', 'system', now(), now()),
  ('0f373bf0-ecaf-57c8-a80c-0821d0144c49', NULL, 'bf55a922-22dc-5b90-af92-1065751d059a', 'd283fa5d-2809-498a-8f13-d92085ff8288', 'product.make', '17af23e2-7c41-4cec-8457-5a4c3b991dbb', NULL, false,
   '{"sourceType": "MASTER_TABLE_LOOKUP", "resolver": {"type": "GRPC", "method": "GetInsurerMakeByInsurerAndMakeId", "params": ["gInsurerId", "makeId"], "service": "motor_insurer", "responseKey": "code"}}'::jsonb,
   false, 0, '1.0', true, false, 'system', 'system', now(), now()),
  ('908b50da-081b-5be0-9f94-399cc444d977', NULL, 'bf55a922-22dc-5b90-af92-1065751d059a', 'd283fa5d-2809-498a-8f13-d92085ff8288', 'product.makeName', '17af23e2-7c41-4cec-8457-5a4c3b991dbb', NULL, false,
   '{"sourceType": "STATIC_VALUE", "value": ""}'::jsonb,
   false, 0, '1.0', true, false, 'system', 'system', now(), now()),
  ('786b14a8-80d9-52b9-8c51-b1c4415b8b31', NULL, 'bf55a922-22dc-5b90-af92-1065751d059a', 'd283fa5d-2809-498a-8f13-d92085ff8288', 'product.model', '17af23e2-7c41-4cec-8457-5a4c3b991dbb', NULL, false,
   '{"sourceType": "STATIC_VALUE", "value": ""}'::jsonb,
   false, 0, '1.0', true, false, 'system', 'system', now(), now()),
  ('36963906-29d8-52c8-9878-5dc88b646c94', NULL, 'bf55a922-22dc-5b90-af92-1065751d059a', 'd283fa5d-2809-498a-8f13-d92085ff8288', 'product.modelName', '17af23e2-7c41-4cec-8457-5a4c3b991dbb', NULL, false,
   '{"sourceType": "STATIC_VALUE", "value": ""}'::jsonb,
   false, 0, '1.0', true, false, 'system', 'system', now(), now()),
  ('506c3a8b-756f-56e0-9f83-5e5410ba3a09', NULL, 'bf55a922-22dc-5b90-af92-1065751d059a', 'd283fa5d-2809-498a-8f13-d92085ff8288', 'product.variant', '17af23e2-7c41-4cec-8457-5a4c3b991dbb', NULL, false,
   '{"sourceType": "MASTER_TABLE_LOOKUP", "resolver": {"method": "GetInsurerVariantByInsurer", "params": ["variantId", "gInsurerId"], "service": "motor_insurer", "responseKey": "code"}}'::jsonb,
   false, 0, '1.0', true, false, 'system', 'system', now(), now()),
  ('e2bf66a2-99cb-5c45-8464-f57e6c1ed50f', NULL, 'bf55a922-22dc-5b90-af92-1065751d059a', 'd283fa5d-2809-498a-8f13-d92085ff8288', 'product.variantName', '17af23e2-7c41-4cec-8457-5a4c3b991dbb', NULL, false,
   '{"sourceType": "STATIC_VALUE", "value": ""}'::jsonb,
   false, 0, '1.0', true, false, 'system', 'system', now(), now()),
  ('29924676-4ec8-5ca3-ae8d-e38527462511', NULL, 'bf55a922-22dc-5b90-af92-1065751d059a', 'd283fa5d-2809-498a-8f13-d92085ff8288', 'product.rtoCode', '17af23e2-7c41-4cec-8457-5a4c3b991dbb', NULL, false,
   '{"sourceType": "MASTER_TABLE_LOOKUP", "resolver": {"type": "GRPC", "method": "GetByInsurerAndRto", "params": ["gInsurerId", "rtoId"], "service": "motor_insurer", "responseKey": "code"}}'::jsonb,
   false, 0, '1.0', true, false, 'system', 'system', now(), now()),
  ('0f3b3209-0462-5b3a-8d81-f48c82344637', NULL, 'bf55a922-22dc-5b90-af92-1065751d059a', 'd283fa5d-2809-498a-8f13-d92085ff8288', 'product.regNumber', '17af23e2-7c41-4cec-8457-5a4c3b991dbb', NULL, false,
   '{"sourceType": "USER_INPUT", "sourcePath": "registrationNo", "default": ""}'::jsonb,
   false, 0, '1.0', true, false, 'system', 'system', now(), now()),
  ('8237263f-2de8-5fc0-b4a1-d4db4af3ffd3', NULL, 'bf55a922-22dc-5b90-af92-1065751d059a', 'd283fa5d-2809-498a-8f13-d92085ff8288', 'product.registrationDate', '17af23e2-7c41-4cec-8457-5a4c3b991dbb', NULL, false,
   '{"sourceType": "USER_INPUT", "sourcePath": "registrationDate", "transformFn": {"type": "date_format", "format": "YYYY-MM-DD"}}'::jsonb,
   false, 0, '1.0', true, false, 'system', 'system', now(), now()),
  ('3c84c68e-4232-56a1-bbca-dd33ee42596e', NULL, 'bf55a922-22dc-5b90-af92-1065751d059a', 'd283fa5d-2809-498a-8f13-d92085ff8288', 'product.yearOfManufacture', '17af23e2-7c41-4cec-8457-5a4c3b991dbb', NULL, false,
   '{"sourceType": "COMPUTED_FIELD", "formula": "String(registrationDate).substring(0,4)", "dependsOn": ["registrationDate"]}'::jsonb,
   false, 0, '1.0', true, false, 'system', 'system', now(), now()),
  ('e067f198-3f09-5c93-9557-ed0010d262bf', NULL, 'bf55a922-22dc-5b90-af92-1065751d059a', 'd283fa5d-2809-498a-8f13-d92085ff8288', 'product.sumInsured', '17af23e2-7c41-4cec-8457-5a4c3b991dbb', NULL, false,
   '{"sourceType": "USER_INPUT", "sourcePath": "IDV", "default": 0}'::jsonb,
   false, 0, '1.0', true, false, 'system', 'system', now(), now()),
  ('91d3ffd4-4d23-53b6-94cf-5a4adf7fca50', NULL, 'bf55a922-22dc-5b90-af92-1065751d059a', 'd283fa5d-2809-498a-8f13-d92085ff8288', 'product.noOfPastClaims', '17af23e2-7c41-4cec-8457-5a4c3b991dbb', NULL, false,
   '{"sourceType": "STATIC_VALUE", "value": 0}'::jsonb,
   false, 0, '1.0', true, false, 'system', 'system', now(), now())
ON CONFLICT (id) DO UPDATE SET
  external_field_path = EXCLUDED.external_field_path,
  mapping_config      = EXCLUDED.mapping_config,
  data_direction_id   = EXCLUDED.data_direction_id,
  is_active           = EXCLUDED.is_active,
  is_deleted          = EXCLUDED.is_deleted,
  updated_by          = EXCLUDED.updated_by,
  updated_at          = now();
`,
  },
  {
    db: 'api',
    name: '28 plan rows + IDV conditionals',
    sql: `
-- IDV: send sumInsured only when the user gives an IDV, else let Kotak calculate
UPDATE field_mappings SET mapping_config = $j\${"sourceType": "CONDITIONAL_LOGIC", "conditions": [{"when": "EXISTS", "field": "IDV", "then": {"sourceType": "USER_INPUT", "sourcePath": "IDV"}}, {"when": "DEFAULT", "then": null}]}$j$::jsonb, updated_at=now()
WHERE id='e067f198-3f09-5c93-9557-ed0010d262bf';
UPDATE field_mappings SET mapping_config = $j\${"sourceType": "CONDITIONAL_LOGIC", "conditions": [{"when": "EXISTS", "field": "IDV", "then": ""}, {"when": "DEFAULT", "then": "STD"}]}$j$::jsonb, updated_at=now()
WHERE id='f8b0e7ad-6faf-5ae5-8ff6-aa46e568d33c';

-- plan: CPA coverage + add-ons
INSERT INTO field_mappings
  (id, field_id, i_registry_id, api_category_id, external_field_path, data_direction_id,
   transform_fn_id, is_external_only_field, mapping_config,
   is_array_mapping, array_depth, version, is_active, is_deleted,
   created_by, updated_by, created_at, updated_at)
VALUES
  ('a1f8ede9-1459-5e00-85f6-d74cfec36405', NULL, 'bf55a922-22dc-5b90-af92-1065751d059a', 'd283fa5d-2809-498a-8f13-d92085ff8288', 'plan.coverages[0].coverageCode', '17af23e2-7c41-4cec-8457-5a4c3b991dbb', NULL, false,
   $j\${"sourceType": "STATIC_VALUE", "value": "CPA"}$j$::jsonb, false, 0, '1.0', true, false, 'system', 'system', now(), now()),
  ('48015742-bc82-5d07-bed1-0631e28b172f', NULL, 'bf55a922-22dc-5b90-af92-1065751d059a', 'd283fa5d-2809-498a-8f13-d92085ff8288', 'plan.coverages[0].params[0].paramId', '17af23e2-7c41-4cec-8457-5a4c3b991dbb', NULL, false,
   $j\${"sourceType": "STATIC_VALUE", "value": "Tenure"}$j$::jsonb, false, 0, '1.0', true, false, 'system', 'system', now(), now()),
  ('6f9d368a-c0c5-53b3-b371-c0c62d1bbef4', NULL, 'bf55a922-22dc-5b90-af92-1065751d059a', 'd283fa5d-2809-498a-8f13-d92085ff8288', 'plan.coverages[0].params[0].paramValue', '17af23e2-7c41-4cec-8457-5a4c3b991dbb', NULL, false,
   $j\${"sourceType": "STATIC_VALUE", "value": "3"}$j$::jsonb, false, 0, '1.0', true, false, 'system', 'system', now(), now()),
  ('56bdf113-b4a5-564c-b6f0-af1d6d1f6b69', NULL, 'bf55a922-22dc-5b90-af92-1065751d059a', 'd283fa5d-2809-498a-8f13-d92085ff8288', 'plan.coverages[0].risks[0].limit', '17af23e2-7c41-4cec-8457-5a4c3b991dbb', NULL, false,
   $j\${"sourceType": "STATIC_VALUE", "value": 1500000}$j$::jsonb, false, 0, '1.0', true, false, 'system', 'system', now(), now()),
  ('e7746f99-5253-532e-82b9-2c833fe9ab50', NULL, 'bf55a922-22dc-5b90-af92-1065751d059a', 'd283fa5d-2809-498a-8f13-d92085ff8288', 'plan.addOns[0].addOnCode', '17af23e2-7c41-4cec-8457-5a4c3b991dbb', NULL, false,
   $j\${"sourceType": "STATIC_VALUE", "value": "TYR"}$j$::jsonb, false, 0, '1.0', true, false, 'system', 'system', now(), now()),
  ('1b7a6143-8100-5455-b463-76de43a85563', NULL, 'bf55a922-22dc-5b90-af92-1065751d059a', 'd283fa5d-2809-498a-8f13-d92085ff8288', 'plan.addOns[1].addOnCode', '17af23e2-7c41-4cec-8457-5a4c3b991dbb', NULL, false,
   $j\${"sourceType": "STATIC_VALUE", "value": "CON"}$j$::jsonb, false, 0, '1.0', true, false, 'system', 'system', now(), now()),
  ('8eeef817-6408-5f91-8ee3-8338b6c6d0bb', NULL, 'bf55a922-22dc-5b90-af92-1065751d059a', 'd283fa5d-2809-498a-8f13-d92085ff8288', 'plan.addOns[2].addOnCode', '17af23e2-7c41-4cec-8457-5a4c3b991dbb', NULL, false,
   $j\${"sourceType": "STATIC_VALUE", "value": "LOP"}$j$::jsonb, false, 0, '1.0', true, false, 'system', 'system', now(), now()),
  ('633c2440-b8b8-5857-ab1b-162429056ac0', NULL, 'bf55a922-22dc-5b90-af92-1065751d059a', 'd283fa5d-2809-498a-8f13-d92085ff8288', 'plan.addOns[3].addOnCode', '17af23e2-7c41-4cec-8457-5a4c3b991dbb', NULL, false,
   $j\${"sourceType": "STATIC_VALUE", "value": "RSA"}$j$::jsonb, false, 0, '1.0', true, false, 'system', 'system', now(), now()),
  ('b20267eb-b834-562d-8c73-a3222bd1f26b', NULL, 'bf55a922-22dc-5b90-af92-1065751d059a', 'd283fa5d-2809-498a-8f13-d92085ff8288', 'plan.addOns[4].addOnCode', '17af23e2-7c41-4cec-8457-5a4c3b991dbb', NULL, false,
   $j\${"sourceType": "STATIC_VALUE", "value": "EP"}$j$::jsonb, false, 0, '1.0', true, false, 'system', 'system', now(), now()),
  ('eb265d2f-8e21-5dc0-b409-0f009442a450', NULL, 'bf55a922-22dc-5b90-af92-1065751d059a', 'd283fa5d-2809-498a-8f13-d92085ff8288', 'plan.addOns[5].addOnCode', '17af23e2-7c41-4cec-8457-5a4c3b991dbb', NULL, false,
   $j\${"sourceType": "STATIC_VALUE", "value": "DEP"}$j$::jsonb, false, 0, '1.0', true, false, 'system', 'system', now(), now())
ON CONFLICT (id) DO UPDATE SET
  external_field_path = EXCLUDED.external_field_path,
  mapping_config      = EXCLUDED.mapping_config,
  data_direction_id   = EXCLUDED.data_direction_id,
  is_active = true, is_deleted = false, updated_at = now();
`,
  },
  {
    db: 'api',
    name: '29 response mappings (base)',
    sql: `
INSERT INTO field_mappings
  (id, field_id, i_registry_id, api_category_id, external_field_path, data_direction_id,
   transform_fn_id, is_external_only_field, mapping_config,
   is_array_mapping, array_depth, version, is_active, is_deleted,
   created_by, updated_by, created_at, updated_at)
VALUES
  ('761ac6d0-32c9-5f95-a149-aad1328edeb6', NULL, 'bf55a922-22dc-5b90-af92-1065751d059a', 'd283fa5d-2809-498a-8f13-d92085ff8288', 'premium.totalPremium', 'f964791f-e795-41f2-8ca9-2635bd2b1c80', NULL, false,
   $j\${"sourceType": "USER_INPUT", "sourcePath": "plans[0].payablePremium", "transformFn": {"type": "currency_to_number", "decimals": 0}}$j$::jsonb, false, 0, '1.0', true, false, 'system', 'system', now(), now()),
  ('4dd415ce-48db-5204-9df7-309c1d260d46', NULL, 'bf55a922-22dc-5b90-af92-1065751d059a', 'd283fa5d-2809-498a-8f13-d92085ff8288', 'premium.netPremium', 'f964791f-e795-41f2-8ca9-2635bd2b1c80', NULL, false,
   $j\${"sourceType": "USER_INPUT", "sourcePath": "plans[0].premBreakdown[0].annualPremium", "transformFn": {"type": "currency_to_number", "decimals": 0}}$j$::jsonb, false, 0, '1.0', true, false, 'system', 'system', now(), now()),
  ('85be9776-f38d-5657-9b79-953dba943565', NULL, 'bf55a922-22dc-5b90-af92-1065751d059a', 'd283fa5d-2809-498a-8f13-d92085ff8288', 'premium.gst', 'f964791f-e795-41f2-8ca9-2635bd2b1c80', NULL, false,
   $j\${"sourceType": "ARRAY_FILTER", "arrayPath": "plans.premBreakdown.componentBreakdown", "filters": {"type": "^GST$"}, "returnField": "amount", "transformFn": {"type": "currency_to_number", "decimals": 0}}$j$::jsonb, false, 0, '1.0', true, false, 'system', 'system', now(), now()),
  ('10fb2ba4-b19e-5585-90dc-1ce966bf33e5', NULL, 'bf55a922-22dc-5b90-af92-1065751d059a', 'd283fa5d-2809-498a-8f13-d92085ff8288', 'premium.ncbdiscount', 'f964791f-e795-41f2-8ca9-2635bd2b1c80', NULL, false,
   $j\${"sourceType": "ARRAY_FILTER", "arrayPath": "plans.premBreakdown.componentBreakdown", "filters": {"type": "^NCB$"}, "returnField": "amount", "transformFn": {"type": "currency_to_number", "decimals": 0}}$j$::jsonb, false, 0, '1.0', true, false, 'system', 'system', now(), now()),
  ('91f2bb00-c471-52cb-8458-a306596363a9', NULL, 'bf55a922-22dc-5b90-af92-1065751d059a', 'd283fa5d-2809-498a-8f13-d92085ff8288', 'premium.basicODPremium', 'f964791f-e795-41f2-8ca9-2635bd2b1c80', NULL, false,
   $j\${"sourceType": "ARRAY_FILTER", "arrayPath": "plans.coverages", "filters": {"coverageCode": "^OD_Premium$"}, "returnField": "netPremium", "transformFn": {"type": "currency_to_number", "decimals": 0}}$j$::jsonb, false, 0, '1.0', true, false, 'system', 'system', now(), now()),
  ('ea0e0409-e91b-54e4-9598-baf51d739fca', NULL, 'bf55a922-22dc-5b90-af92-1065751d059a', 'd283fa5d-2809-498a-8f13-d92085ff8288', 'premium.basicTPPremium', 'f964791f-e795-41f2-8ca9-2635bd2b1c80', NULL, false,
   $j\${"sourceType": "ARRAY_FILTER", "arrayPath": "plans.coverages", "filters": {"coverageCode": "^TP$"}, "returnField": "netPremium", "transformFn": {"type": "currency_to_number", "decimals": 0}}$j$::jsonb, false, 0, '1.0', true, false, 'system', 'system', now(), now()),
  ('69f021f0-6d8d-54e2-9a4f-377dd92b2518', NULL, 'bf55a922-22dc-5b90-af92-1065751d059a', 'd283fa5d-2809-498a-8f13-d92085ff8288', 'policyDetails.recommendedIdv', 'f964791f-e795-41f2-8ca9-2635bd2b1c80', NULL, false,
   $j\${"sourceType": "USER_INPUT", "sourcePath": "product.standardIDV"}$j$::jsonb, false, 0, '1.0', true, false, 'system', 'system', now(), now()),
  ('79da6e6f-3474-53dd-a8ed-1641a04b38a2', NULL, 'bf55a922-22dc-5b90-af92-1065751d059a', 'd283fa5d-2809-498a-8f13-d92085ff8288', 'policyDetails.lowerIdv', 'f964791f-e795-41f2-8ca9-2635bd2b1c80', NULL, false,
   $j\${"sourceType": "USER_INPUT", "sourcePath": "product.minSumInsured"}$j$::jsonb, false, 0, '1.0', true, false, 'system', 'system', now(), now()),
  ('bdbfaddb-f5c0-577b-9702-64bdde3ba30e', NULL, 'bf55a922-22dc-5b90-af92-1065751d059a', 'd283fa5d-2809-498a-8f13-d92085ff8288', 'policyDetails.higherIdv', 'f964791f-e795-41f2-8ca9-2635bd2b1c80', NULL, false,
   $j\${"sourceType": "USER_INPUT", "sourcePath": "product.maxSumInsured"}$j$::jsonb, false, 0, '1.0', true, false, 'system', 'system', now(), now()),
  ('7de4e942-3f97-5644-bcaa-844f801e9614', NULL, 'bf55a922-22dc-5b90-af92-1065751d059a', 'd283fa5d-2809-498a-8f13-d92085ff8288', 'policyDetails.selectedIdv', 'f964791f-e795-41f2-8ca9-2635bd2b1c80', NULL, false,
   $j\${"sourceType": "USER_INPUT", "sourcePath": "product.sumInsured"}$j$::jsonb, false, 0, '1.0', true, false, 'system', 'system', now(), now()),
  ('4507a848-6b75-5947-a9c8-44745d3f9a64', NULL, 'bf55a922-22dc-5b90-af92-1065751d059a', 'd283fa5d-2809-498a-8f13-d92085ff8288', 'policyDetails.ncbPercent', 'f964791f-e795-41f2-8ca9-2635bd2b1c80', NULL, false,
   $j\${"sourceType": "ARRAY_FILTER", "arrayPath": "plans.premBreakdown.componentBreakdown", "filters": {"type": "^NCB$"}, "returnField": "percentage"}$j$::jsonb, false, 0, '1.0', true, false, 'system', 'system', now(), now()),
  ('0b4d1730-bf35-5152-b727-0b1f74219694', NULL, 'bf55a922-22dc-5b90-af92-1065751d059a', 'd283fa5d-2809-498a-8f13-d92085ff8288', 'policyDetails.policyStartDate', 'f964791f-e795-41f2-8ca9-2635bd2b1c80', NULL, false,
   $j\${"sourceType": "USER_INPUT", "sourcePath": "effectiveDate", "transformFn": {"type": "date_format", "format": "DD/MM/YYYY"}}$j$::jsonb, false, 0, '1.0', true, false, 'system', 'system', now(), now()),
  ('9ebd5cae-9bbb-5922-97f1-67532b228666', NULL, 'bf55a922-22dc-5b90-af92-1065751d059a', 'd283fa5d-2809-498a-8f13-d92085ff8288', 'policyDetails.policyEndDate', 'f964791f-e795-41f2-8ca9-2635bd2b1c80', NULL, false,
   $j\${"sourceType": "USER_INPUT", "sourcePath": "expiryDate", "transformFn": {"type": "date_format", "format": "DD/MM/YYYY"}}$j$::jsonb, false, 0, '1.0', true, false, 'system', 'system', now(), now()),
  ('eeb00747-9444-5bcd-bbd2-eca8d1d2ba40', NULL, 'bf55a922-22dc-5b90-af92-1065751d059a', 'd283fa5d-2809-498a-8f13-d92085ff8288', 'quoteNumber', 'f964791f-e795-41f2-8ca9-2635bd2b1c80', NULL, false,
   $j\${"sourceType": "USER_INPUT", "sourcePath": "offerId"}$j$::jsonb, false, 0, '1.0', true, false, 'system', 'system', now(), now()),
  ('08cb9a26-0fb2-555c-a862-534c5a781b41', NULL, 'bf55a922-22dc-5b90-af92-1065751d059a', 'd283fa5d-2809-498a-8f13-d92085ff8288', 'riskDetails.registrationNo', 'f964791f-e795-41f2-8ca9-2635bd2b1c80', NULL, false,
   $j\${"sourceType": "USER_INPUT", "sourcePath": "product.regNumber"}$j$::jsonb, false, 0, '1.0', true, false, 'system', 'system', now(), now()),
  ('8bbaf55f-6b86-5a77-bc7a-a03b320a0e54', NULL, 'bf55a922-22dc-5b90-af92-1065751d059a', 'd283fa5d-2809-498a-8f13-d92085ff8288', 'riskDetails.registrationDate', 'f964791f-e795-41f2-8ca9-2635bd2b1c80', NULL, false,
   $j\${"sourceType": "USER_INPUT", "sourcePath": "product.registrationDate"}$j$::jsonb, false, 0, '1.0', true, false, 'system', 'system', now(), now()),
  ('f41b42e5-1a6e-5d3a-bdb0-e83fe96a49b5', NULL, 'bf55a922-22dc-5b90-af92-1065751d059a', 'd283fa5d-2809-498a-8f13-d92085ff8288', 'riskDetails.manufactureYear', 'f964791f-e795-41f2-8ca9-2635bd2b1c80', NULL, false,
   $j\${"sourceType": "USER_INPUT", "sourcePath": "product.yearOfManufacture"}$j$::jsonb, false, 0, '1.0', true, false, 'system', 'system', now(), now()),
  ('bbf2b65e-7e8c-55ea-9bc7-c4dfc0072ab0', NULL, 'bf55a922-22dc-5b90-af92-1065751d059a', 'd283fa5d-2809-498a-8f13-d92085ff8288', 'riskDetails.previousInsurerName', 'f964791f-e795-41f2-8ca9-2635bd2b1c80', NULL, false,
   $j\${"sourceType": "USER_INPUT", "sourcePath": "product.prevPolicy.insurerName"}$j$::jsonb, false, 0, '1.0', true, false, 'system', 'system', now(), now()),
  ('386f2f6f-ea48-5081-b2bc-241f87ba2cee', NULL, 'bf55a922-22dc-5b90-af92-1065751d059a', 'd283fa5d-2809-498a-8f13-d92085ff8288', 'riskDetails.previousPolicNumber', 'f964791f-e795-41f2-8ca9-2635bd2b1c80', NULL, false,
   $j\${"sourceType": "USER_INPUT", "sourcePath": "product.prevPolicy.policyNumber"}$j$::jsonb, false, 0, '1.0', true, false, 'system', 'system', now(), now()),
  ('a34a9781-29d0-514e-ac05-7d263ada2b46', NULL, 'bf55a922-22dc-5b90-af92-1065751d059a', 'd283fa5d-2809-498a-8f13-d92085ff8288', 'riskDetails.seatingCapacity', 'f964791f-e795-41f2-8ca9-2635bd2b1c80', NULL, false,
   $j\${"sourceType": "USER_INPUT", "sourcePath": "product.seatingCapacity"}$j$::jsonb, false, 0, '1.0', true, false, 'system', 'system', now(), now()),
  ('bff311d7-6d15-5bda-b1fe-f3d2365d3a3e', NULL, 'bf55a922-22dc-5b90-af92-1065751d059a', 'd283fa5d-2809-498a-8f13-d92085ff8288', 'riskDetails.cubicCapacity', 'f964791f-e795-41f2-8ca9-2635bd2b1c80', NULL, false,
   $j\${"sourceType": "USER_INPUT", "sourcePath": "product.cc"}$j$::jsonb, false, 0, '1.0', true, false, 'system', 'system', now(), now()),
  ('c41b06f8-30e7-5d4e-8485-d6358c09607f', NULL, 'bf55a922-22dc-5b90-af92-1065751d059a', 'd283fa5d-2809-498a-8f13-d92085ff8288', 'riskDetails.fuel.name', 'f964791f-e795-41f2-8ca9-2635bd2b1c80', NULL, false,
   $j\${"sourceType": "USER_INPUT", "sourcePath": "product.fuelType"}$j$::jsonb, false, 0, '1.0', true, false, 'system', 'system', now(), now()),
  ('41800432-14cc-572a-ad77-b366eb9c5f9c', NULL, 'bf55a922-22dc-5b90-af92-1065751d059a', 'd283fa5d-2809-498a-8f13-d92085ff8288', 'riskDetails.make.name', 'f964791f-e795-41f2-8ca9-2635bd2b1c80', NULL, false,
   $j\${"sourceType": "USER_INPUT", "sourcePath": "product.makeName"}$j$::jsonb, false, 0, '1.0', true, false, 'system', 'system', now(), now()),
  ('ecd9629a-7162-5f1a-9b21-64c7e70773ea', NULL, 'bf55a922-22dc-5b90-af92-1065751d059a', 'd283fa5d-2809-498a-8f13-d92085ff8288', 'riskDetails.model.name', 'f964791f-e795-41f2-8ca9-2635bd2b1c80', NULL, false,
   $j\${"sourceType": "USER_INPUT", "sourcePath": "product.modelName"}$j$::jsonb, false, 0, '1.0', true, false, 'system', 'system', now(), now()),
  ('8d5c9024-c754-5ab7-bf92-54e58dd43bae', NULL, 'bf55a922-22dc-5b90-af92-1065751d059a', 'd283fa5d-2809-498a-8f13-d92085ff8288', 'riskDetails.variant.name', 'f964791f-e795-41f2-8ca9-2635bd2b1c80', NULL, false,
   $j\${"sourceType": "USER_INPUT", "sourcePath": "product.variantName"}$j$::jsonb, false, 0, '1.0', true, false, 'system', 'system', now(), now()),
  ('fa3d473f-3359-590e-b25b-074058ac9bd4', NULL, 'bf55a922-22dc-5b90-af92-1065751d059a', 'd283fa5d-2809-498a-8f13-d92085ff8288', 'policyDetails.businessType', 'f964791f-e795-41f2-8ca9-2635bd2b1c80', NULL, false,
   $j\${"sourcePath": "businessKeyName", "sourceType": "USER_INPUT"}$j$::jsonb, false, 0, '1.0', true, false, 'system', 'system', now(), now()),
  ('f44a67a8-9d59-5ce8-9f4c-01a06aab35ec', NULL, 'bf55a922-22dc-5b90-af92-1065751d059a', 'd283fa5d-2809-498a-8f13-d92085ff8288', 'insurerName', 'f964791f-e795-41f2-8ca9-2635bd2b1c80', NULL, false,
   $j\${"resolver": {"type": "GRPC", "method": "GetInsurer", "params": ["gInsurerId"], "service": "masters", "payloadKey": "id", "responseKey": "companyName"}, "sourceType": "MASTER_TABLE_LOOKUP"}$j$::jsonb, false, 0, '1.0', true, false, 'system', 'system', now(), now()),
  ('221369f7-6190-5cb2-b9ad-e7ee52331f46', NULL, 'bf55a922-22dc-5b90-af92-1065751d059a', 'd283fa5d-2809-498a-8f13-d92085ff8288', 'insurerLogo', 'f964791f-e795-41f2-8ca9-2635bd2b1c80', NULL, false,
   $j\${"sourcePath": "insurerLogoPath", "sourceType": "USER_INPUT"}$j$::jsonb, false, 0, '1.0', true, false, 'system', 'system', now(), now()),
  ('825df14a-3060-5552-aba3-ba9917333615', NULL, 'bf55a922-22dc-5b90-af92-1065751d059a', 'd283fa5d-2809-498a-8f13-d92085ff8288', 'insurerId', 'f964791f-e795-41f2-8ca9-2635bd2b1c80', NULL, false,
   $j\${"resolver": {"type": "GRPC", "method": "GetInsurer", "params": ["gInsurerId"], "service": "masters", "payloadKey": "id", "responseKey": "id"}, "sourceType": "MASTER_TABLE_LOOKUP"}$j$::jsonb, false, 0, '1.0', true, false, 'system', 'system', now(), now()),
  ('07667f28-11a0-57f8-89c3-3f41fd758c46', NULL, 'bf55a922-22dc-5b90-af92-1065751d059a', 'd283fa5d-2809-498a-8f13-d92085ff8288', 'addons', 'f964791f-e795-41f2-8ca9-2635bd2b1c80', NULL, false,
   $j\${"sourceType": "COMPUTED_FIELD", "formula": "buildAddonsArray", "addonFields": [{"id": "fbbb186b-60d5-4348-a744-1abb5af3e076", "name": "Zero Depreciation", "resolver": {"sourceType": "ARRAY_FILTER", "arrayPath": "plans.addOns", "filters": {"addOnCode": "^DEP$"}, "returnField": "netPremium", "transformFn": {"type": "currency_to_number", "decimals": 0}}}, {"id": "aeae1ec1-1351-4e5e-bc2c-b5b1dced5ee6", "name": "Tyre", "resolver": {"sourceType": "ARRAY_FILTER", "arrayPath": "plans.addOns", "filters": {"addOnCode": "^TYR$"}, "returnField": "netPremium", "transformFn": {"type": "currency_to_number", "decimals": 0}}}, {"id": "7db0a527-7e6a-4a05-87c6-b36383169ec7", "name": "Consumable Cover", "resolver": {"sourceType": "ARRAY_FILTER", "arrayPath": "plans.addOns", "filters": {"addOnCode": "^CON$"}, "returnField": "netPremium", "transformFn": {"type": "currency_to_number", "decimals": 0}}}, {"id": "14167dd3-748a-4473-89f7-437e91e05388", "name": "Loss of Personal Belongings", "resolver": {"sourceType": "ARRAY_FILTER", "arrayPath": "plans.addOns", "filters": {"addOnCode": "^LOP$"}, "returnField": "netPremium", "transformFn": {"type": "currency_to_number", "decimals": 0}}}, {"id": "7c2088a4-899a-4632-b0ce-7a4bab1ba1c9", "name": "RoadSide Assistance", "resolver": {"sourceType": "ARRAY_FILTER", "arrayPath": "plans.addOns", "filters": {"addOnCode": "^RSA$"}, "returnField": "netPremium", "transformFn": {"type": "currency_to_number", "decimals": 0}}}, {"id": "67ab28e6-97c5-42c2-912c-23eb7a349388", "name": "Engine Protector", "resolver": {"sourceType": "ARRAY_FILTER", "arrayPath": "plans.addOns", "filters": {"addOnCode": "^EP$"}, "returnField": "netPremium", "transformFn": {"type": "currency_to_number", "decimals": 0}}}]}$j$::jsonb, false, 0, '1.0', true, false, 'system', 'system', now(), now())
ON CONFLICT (id) DO UPDATE SET
  external_field_path = EXCLUDED.external_field_path,
  mapping_config      = EXCLUDED.mapping_config,
  data_direction_id   = EXCLUDED.data_direction_id,
  is_active = true, is_deleted = false, updated_at = now();
`,
  },
  {
    db: 'api',
    name: '30 Tenure + DEP params (v1)',
    sql: `
-- 1) Tenure 3 -> 1
UPDATE field_mappings
SET mapping_config = $j\${"sourceType": "STATIC_VALUE", "value": "1"}$j$::jsonb, updated_at = now()
WHERE id = '6f9d368a-c0c5-53b3-b371-c0c62d1bbef4';

-- 2) DEP params (DEP is addOns[4])
INSERT INTO field_mappings
  (id, field_id, i_registry_id, api_category_id, external_field_path, data_direction_id,
   transform_fn_id, is_external_only_field, mapping_config,
   is_array_mapping, array_depth, version, is_active, is_deleted,
   created_by, updated_by, created_at, updated_at)
VALUES
  (md5('kotak-dep-p0-id')::uuid::text, NULL, 'bf55a922-22dc-5b90-af92-1065751d059a', 'd283fa5d-2809-498a-8f13-d92085ff8288', 'plan.addOns[4].params[0].paramId', '17af23e2-7c41-4cec-8457-5a4c3b991dbb', NULL, false,
   $j\${"sourceType": "STATIC_VALUE", "value": "No of Claims"}$j$::jsonb, false, 0, '1.0', true, false, 'system', 'system', now(), now()),
  (md5('kotak-dep-p0-val')::uuid::text, NULL, 'bf55a922-22dc-5b90-af92-1065751d059a', 'd283fa5d-2809-498a-8f13-d92085ff8288', 'plan.addOns[4].params[0].paramValue', '17af23e2-7c41-4cec-8457-5a4c3b991dbb', NULL, false,
   $j\${"sourceType": "STATIC_VALUE", "value": "2"}$j$::jsonb, false, 0, '1.0', true, false, 'system', 'system', now(), now()),
  (md5('kotak-dep-p1-id')::uuid::text, NULL, 'bf55a922-22dc-5b90-af92-1065751d059a', 'd283fa5d-2809-498a-8f13-d92085ff8288', 'plan.addOns[4].params[1].paramId', '17af23e2-7c41-4cec-8457-5a4c3b991dbb', NULL, false,
   $j\${"sourceType": "STATIC_VALUE", "value": "Prev Policy Has ZD"}$j$::jsonb, false, 0, '1.0', true, false, 'system', 'system', now(), now()),
  (md5('kotak-dep-p1-val')::uuid::text, NULL, 'bf55a922-22dc-5b90-af92-1065751d059a', 'd283fa5d-2809-498a-8f13-d92085ff8288', 'plan.addOns[4].params[1].paramValue', '17af23e2-7c41-4cec-8457-5a4c3b991dbb', NULL, false,
   $j\${"sourceType": "STATIC_VALUE", "value": "yes"}$j$::jsonb, false, 0, '1.0', true, false, 'system', 'system', now(), now())
ON CONFLICT (id) DO UPDATE SET
  mapping_config = EXCLUDED.mapping_config, is_active = true, is_deleted = false, updated_at = now();
`,
  },
  {
    db: 'api',
    name: '31 policyHolderType + DEP params (v2)',
    sql: `
-- 1) policyHolderType must be the static value PERSON
UPDATE field_mappings
SET mapping_config = $j\${"sourceType": "STATIC_VALUE", "value": "PERSON"}$j$::jsonb,
    is_active = true, is_deleted = false, updated_at = now()
WHERE i_registry_id = 'bf55a922-22dc-5b90-af92-1065751d059a'
  AND data_direction_id = '17af23e2-7c41-4cec-8457-5a4c3b991dbb'
  AND external_field_path = 'policyHolder.policyHolderType';

INSERT INTO field_mappings
  (id, field_id, i_registry_id, api_category_id, external_field_path, data_direction_id,
   transform_fn_id, is_external_only_field, mapping_config,
   is_array_mapping, array_depth, version, is_active, is_deleted,
   created_by, updated_by, created_at, updated_at)
SELECT md5('kotak-holder-type')::uuid::text, NULL, 'bf55a922-22dc-5b90-af92-1065751d059a', 'd283fa5d-2809-498a-8f13-d92085ff8288',
       'policyHolder.policyHolderType', '17af23e2-7c41-4cec-8457-5a4c3b991dbb', NULL, false,
       $j\${"sourceType": "STATIC_VALUE", "value": "PERSON"}$j$::jsonb, false, 0, '1.0', true, false, 'system', 'system', now(), now()
WHERE NOT EXISTS (
  SELECT 1 FROM field_mappings
  WHERE i_registry_id = 'bf55a922-22dc-5b90-af92-1065751d059a'
    AND data_direction_id = '17af23e2-7c41-4cec-8457-5a4c3b991dbb'
    AND external_field_path = 'policyHolder.policyHolderType');

-- 2) Move the DEP params from addOns[4] (EP) to addOns[5] (DEP)
DELETE FROM field_mappings
WHERE id IN (md5('kotak-dep-p0-id')::uuid::text, md5('kotak-dep-p0-val')::uuid::text,
             md5('kotak-dep-p1-id')::uuid::text, md5('kotak-dep-p1-val')::uuid::text);

INSERT INTO field_mappings
  (id, field_id, i_registry_id, api_category_id, external_field_path, data_direction_id,
   transform_fn_id, is_external_only_field, mapping_config,
   is_array_mapping, array_depth, version, is_active, is_deleted,
   created_by, updated_by, created_at, updated_at)
VALUES
  (md5('kotak-dep5-p0-id')::uuid::text, NULL, 'bf55a922-22dc-5b90-af92-1065751d059a', 'd283fa5d-2809-498a-8f13-d92085ff8288', 'plan.addOns[5].params[0].paramId', '17af23e2-7c41-4cec-8457-5a4c3b991dbb', NULL, false,
   $j\${"sourceType": "STATIC_VALUE", "value": "No of Claims"}$j$::jsonb, false, 0, '1.0', true, false, 'system', 'system', now(), now()),
  (md5('kotak-dep5-p0-val')::uuid::text, NULL, 'bf55a922-22dc-5b90-af92-1065751d059a', 'd283fa5d-2809-498a-8f13-d92085ff8288', 'plan.addOns[5].params[0].paramValue', '17af23e2-7c41-4cec-8457-5a4c3b991dbb', NULL, false,
   $j\${"sourceType": "STATIC_VALUE", "value": "2"}$j$::jsonb, false, 0, '1.0', true, false, 'system', 'system', now(), now()),
  (md5('kotak-dep5-p1-id')::uuid::text, NULL, 'bf55a922-22dc-5b90-af92-1065751d059a', 'd283fa5d-2809-498a-8f13-d92085ff8288', 'plan.addOns[5].params[1].paramId', '17af23e2-7c41-4cec-8457-5a4c3b991dbb', NULL, false,
   $j\${"sourceType": "STATIC_VALUE", "value": "Prev Policy Has ZD"}$j$::jsonb, false, 0, '1.0', true, false, 'system', 'system', now(), now()),
  (md5('kotak-dep5-p1-val')::uuid::text, NULL, 'bf55a922-22dc-5b90-af92-1065751d059a', 'd283fa5d-2809-498a-8f13-d92085ff8288', 'plan.addOns[5].params[1].paramValue', '17af23e2-7c41-4cec-8457-5a4c3b991dbb', NULL, false,
   $j\${"sourceType": "STATIC_VALUE", "value": "yes"}$j$::jsonb, false, 0, '1.0', true, false, 'system', 'system', now(), now())
ON CONFLICT (id) DO UPDATE SET
  mapping_config = EXCLUDED.mapping_config, is_active = true, is_deleted = false, updated_at = now();
`,
  },
  {
    db: 'api',
    name: '32 operation headers cleanup + retire duplicate operation',
    sql: `
-- remove the Basic Authorization header and the literal {{uuid}}
UPDATE api_operations
SET headers_config = headers_config - 'Authorization' - 'x-z-request-id',
    updated_at = now()
WHERE id = '38a41e48-a489-5a79-bfa5-e729570f4e1b';

-- retire the duplicate operation
UPDATE api_operations
SET is_active = false, is_deleted = true, updated_at = now()
WHERE id = 'e4cf0757-9c10-5936-945a-3d3d5832ace9';
`,
  },
  {
    db: 'api',
    name: '33 extQuoteId / sumInsured updates',
    sql: `
UPDATE field_mappings
SET mapping_config = '{
      "sourceType": "INTERNAL_GENERATION",
      "generationType": "UUID_V4_NO_HYPHENS",
      "transformFn": { "type": "substring", "start": 0, "end": 18 }
    }'::jsonb,
    updated_at = now()
WHERE id = '53e375cd-50d1-538a-8732-71cfa3a093f7';   -- extQuoteId


UPDATE field_mappings
SET mapping_config = '{
      "sourceType": "CONDITIONAL_LOGIC",
      "conditions": [
        { "when": "EXISTS",  "field": "IDV", "then": { "sourceType": "USER_INPUT", "sourcePath": "IDV" } },
        { "when": "DEFAULT", "then": null }
      ],
      "omitIfNull": true
    }'::jsonb,
    updated_at = now()
WHERE id = 'e067f198-3f09-5c93-9557-ed0010d262bf';   -- product.sumInsured


UPDATE field_mappings
SET mapping_config = '{
      "sourceType": "CONDITIONAL_LOGIC",
      "conditions": [
        { "when": "EXISTS",  "field": "IDV", "then": { "sourceType": "USER_INPUT", "sourcePath": "IDV" } },
        { "when": "DEFAULT", "then": 0 }
      ]
    }'::jsonb,
    updated_at = now()
WHERE id = 'e067f198-3f09-5c93-9557-ed0010d262bf';
`,
  },
  {
    db: 'api',
    name: '34 selectable add-on array',
    sql: `
-- 1) remove the 6 fixed add-on rows + the DEP param rows
DELETE FROM field_mappings
WHERE i_registry_id = 'bf55a922-22dc-5b90-af92-1065751d059a'
  AND data_direction_id = '17af23e2-7c41-4cec-8457-5a4c3b991dbb'
  AND (
        external_field_path IN (
          'plan.addOns[0].addOnCode','plan.addOns[1].addOnCode','plan.addOns[2].addOnCode',
          'plan.addOns[3].addOnCode','plan.addOns[4].addOnCode','plan.addOns[5].addOnCode')
     OR external_field_path LIKE 'plan.addOns[%].params[%'
      );

-- 2) selection-driven add-on array (CPA stays fixed, other add-ons follow the user)
INSERT INTO field_mappings
  (id, field_id, i_registry_id, api_category_id, external_field_path, data_direction_id,
   transform_fn_id, is_external_only_field, mapping_config,
   is_array_mapping, array_depth, array_metadata, version, is_active, is_deleted,
   created_by, updated_by, created_at, updated_at)
VALUES
  ('11b8d1f5-76f0-5a40-9c3e-6e0a5f4a1c01', NULL,
   'bf55a922-22dc-5b90-af92-1065751d059a', 'd283fa5d-2809-498a-8f13-d92085ff8288',
   'plan.addOns[*].addOnCode', '17af23e2-7c41-4cec-8457-5a4c3b991dbb', NULL, false,
   $j\${"sourceType": "USER_INPUT", "sourcePath": "_sourceItem"}$j$::jsonb,
   true, 1,
   $j\${"iterationType": "FLAT", "genericArrayPath": "addonCodes", "externalArrayPath": "plan.addOns"}$j$::jsonb,
   '1.0', true, false, 'system', 'system', now(), now()),

  ('11b8d1f5-76f0-5a40-9c3e-6e0a5f4a1c02', NULL,
   'bf55a922-22dc-5b90-af92-1065751d059a', 'd283fa5d-2809-498a-8f13-d92085ff8288',
   'plan.addOns[*].params', '17af23e2-7c41-4cec-8457-5a4c3b991dbb', NULL, false,
   $j\${"sourceType": "CONDITIONAL_LOGIC", "conditions": [{"when": "EQUALS", "field": "_sourceItem", "equals": "DEP", "then": [{"paramId": "No of Claims", "paramValue": "2"}, {"paramId": "Prev Policy Has ZD", "paramValue": "yes"}]}, {"when": "DEFAULT", "then": []}]}$j$::jsonb,
   true, 1,
   $j\${"iterationType": "FLAT", "genericArrayPath": "addonCodes", "externalArrayPath": "plan.addOns"}$j$::jsonb,
   '1.0', true, false, 'system', 'system', now(), now())
ON CONFLICT (id) DO UPDATE SET
  external_field_path = EXCLUDED.external_field_path,
  mapping_config      = EXCLUDED.mapping_config,
  is_array_mapping    = EXCLUDED.is_array_mapping,
  array_depth         = EXCLUDED.array_depth,
  array_metadata      = EXCLUDED.array_metadata,
  is_active = true, is_deleted = false, updated_at = now();
`,
  },
  {
    db: 'api',
    name: '35 extra response rows',
    sql: `
INSERT INTO field_mappings
  (id, field_id, i_registry_id, api_category_id, external_field_path, data_direction_id,
   transform_fn_id, is_external_only_field, mapping_config,
   is_array_mapping, array_depth, version, is_active, is_deleted,
   created_by, updated_by, created_at, updated_at)
VALUES
  ('12d6a961-0439-51fc-835f-3267e87f7284', NULL, 'bf55a922-22dc-5b90-af92-1065751d059a', 'd283fa5d-2809-498a-8f13-d92085ff8288', 'premium.addonPremium', 'f964791f-e795-41f2-8ca9-2635bd2b1c80', NULL, false,
   $j\${"sourceType": "USER_INPUT", "sourcePath": "product.totalAddOn", "transformFn": {"type": "currency_to_number", "decimals": 0}}$j$::jsonb,
   false, 0, '1.0', true, false, 'system', 'system', now(), now()),
  ('9efeff9c-dd62-5072-aad6-7af3d48645f9', NULL, 'bf55a922-22dc-5b90-af92-1065751d059a', 'd283fa5d-2809-498a-8f13-d92085ff8288', 'premium.totalTax', 'f964791f-e795-41f2-8ca9-2635bd2b1c80', NULL, false,
   $j\${"sourceType": "ARRAY_FILTER", "arrayPath": "plans.premBreakdown.componentBreakdown", "filters": {"type": "^GST$"}, "returnField": "amount", "transformFn": {"type": "currency_to_number", "decimals": 0}}$j$::jsonb,
   false, 0, '1.0', true, false, 'system', 'system', now(), now()),
  ('76d9cb4f-ea7b-5d05-a91d-29b89da9a7a7', NULL, 'bf55a922-22dc-5b90-af92-1065751d059a', 'd283fa5d-2809-498a-8f13-d92085ff8288', 'premium.netODPremium', 'f964791f-e795-41f2-8ca9-2635bd2b1c80', NULL, false,
   $j\${"sourceType": "ARRAY_FILTER", "arrayPath": "plans.coverages", "filters": {"coverageCode": "^OD_Premium$"}, "returnField": "netPremium", "transformFn": {"type": "currency_to_number", "decimals": 0}}$j$::jsonb,
   false, 0, '1.0', true, false, 'system', 'system', now(), now()),
  ('2204bf23-34ae-5572-91b5-099fab0ed7da', NULL, 'bf55a922-22dc-5b90-af92-1065751d059a', 'd283fa5d-2809-498a-8f13-d92085ff8288', 'premium.netTPPremium', 'f964791f-e795-41f2-8ca9-2635bd2b1c80', NULL, false,
   $j\${"sourceType": "ARRAY_FILTER", "arrayPath": "plans.coverages", "filters": {"coverageCode": "^TP$"}, "returnField": "netPremium", "transformFn": {"type": "currency_to_number", "decimals": 0}}$j$::jsonb,
   false, 0, '1.0', true, false, 'system', 'system', now(), now()),
  ('84dd73b9-b707-5696-990a-935fb7b50ad0', NULL, 'bf55a922-22dc-5b90-af92-1065751d059a', 'd283fa5d-2809-498a-8f13-d92085ff8288', 'premium.otherdiscount', 'f964791f-e795-41f2-8ca9-2635bd2b1c80', NULL, false,
   $j\${"sourceType": "STATIC_VALUE", "value": 0}$j$::jsonb,
   false, 0, '1.0', true, false, 'system', 'system', now(), now()),
  ('fba67997-90a4-529f-8a85-3d1e4e55538e', NULL, 'bf55a922-22dc-5b90-af92-1065751d059a', 'd283fa5d-2809-498a-8f13-d92085ff8288', 'coverages', 'f964791f-e795-41f2-8ca9-2635bd2b1c80', NULL, false,
   $j\${"sourceType": "COMPUTED_FIELD", "formula": "buildAddonsArray", "addonFields": [{"name": "Owner-Driver PA Cover (CPA)", "resolver": {"sourceType": "ARRAY_FILTER", "arrayPath": "plans.coverages", "filters": {"coverageCode": "^CPA$"}, "returnField": "netPremium", "transformFn": {"type": "currency_to_number", "decimals": 0}}}]}$j$::jsonb,
   false, 0, '1.0', true, false, 'system', 'system', now(), now())
ON CONFLICT (id) DO UPDATE SET
  external_field_path = EXCLUDED.external_field_path,
  mapping_config      = EXCLUDED.mapping_config,
  is_active = true, is_deleted = false, updated_at = now();
`,
  },
  {
    db: 'api',
    name: '36 response anchors fix',
    sql: `
-- Fix: ARRAY_FILTER uses exact match, so remove the ^ and $ anchors
UPDATE field_mappings
SET mapping_config = regexp_replace(mapping_config::text, '"\\^([A-Za-z_]+)\\$"', '"\\1"', 'g')::jsonb,
    updated_at = now()
WHERE i_registry_id    = 'bf55a922-22dc-5b90-af92-1065751d059a'      -- Kotak insurer_registry
  AND data_direction_id = 'f964791f-e795-41f2-8ca9-2635bd2b1c80'     -- Outbound (response -> UI)
  AND mapping_config::text LIKE '%"^%';
`,
  },
  {
    db: 'api',
    name: '37 productCode conditional (rollover)',
    sql: `
UPDATE field_mappings
SET mapping_config = $j$
{
  "sourceType": "CONDITIONAL_LOGIC",
  "conditions": [
    { "when": "EQUALS", "field": "businessKeyName", "equals": "Roll Over", "then": "1011" },
    { "when": "DEFAULT", "then": "1063" }
  ]
}$j$::jsonb,
    updated_at = now()
WHERE id = '9f2600ea-885d-5a3e-8f80-15bfd04721c6';
`,
  },
  {
    db: 'api',
    name: '38 rollover prevPolicy mappings',
    sql: `
INSERT INTO field_mappings
  (id, field_id, i_registry_id, api_category_id, external_field_path, data_direction_id,
   transform_fn_id, is_external_only_field, mapping_config,
   is_array_mapping, array_depth, version, is_active, is_deleted,
   created_by, updated_by, created_at, updated_at)
VALUES
  (md5('kotak-rollover-prev-policytype')::uuid::text, NULL,
   'bf55a922-22dc-5b90-af92-1065751d059a', 'd283fa5d-2809-498a-8f13-d92085ff8288',
   'product.prevPolicy.policyType', '17af23e2-7c41-4cec-8457-5a4c3b991dbb', NULL, false,
   $j\${"sourceType": "STATIC_VALUE", "value": "Comprehensive"}$j$::jsonb,
   false, 0, '1.0', true, false, 'system', 'system', now(), now()),

  (md5('kotak-rollover-prev-expiry')::uuid::text, NULL,
   'bf55a922-22dc-5b90-af92-1065751d059a', 'd283fa5d-2809-498a-8f13-d92085ff8288',
   'product.prevPolicy.expiryDate', '17af23e2-7c41-4cec-8457-5a4c3b991dbb', NULL, false,
   $j\${"sourceType": "USER_INPUT", "sourcePath": "tpExpiryDate", "transformFn": {"type": "date_format", "format": "YYYY-MM-DD"}}$j$::jsonb,
   false, 0, '1.0', true, false, 'system', 'system', now(), now()),

  (md5('kotak-rollover-prev-policyno')::uuid::text, NULL,
   'bf55a922-22dc-5b90-af92-1065751d059a', 'd283fa5d-2809-498a-8f13-d92085ff8288',
   'product.prevPolicy.policyNumber', '17af23e2-7c41-4cec-8457-5a4c3b991dbb', NULL, false,
   $j\${"sourceType": "USER_INPUT", "sourcePath": "prevPolicyNo"}$j$::jsonb,
   false, 0, '1.0', true, false, 'system', 'system', now(), now()),

  (md5('kotak-rollover-prev-insurer')::uuid::text, NULL,
   'bf55a922-22dc-5b90-af92-1065751d059a', 'd283fa5d-2809-498a-8f13-d92085ff8288',
   'product.prevPolicy.insurerName', '17af23e2-7c41-4cec-8457-5a4c3b991dbb', NULL, false,
   $j\${
     "sourceType": "CONDITIONAL_LOGIC",
     "conditions": [
       { "when": "EXISTS", "field": "prevInsurerId",
         "then": { "sourceType": "MASTER_TABLE_LOOKUP",
                   "resolver": { "type": "GRPC", "method": "GetInsurerPreviousInsurerByInsurerIds",
                                 "params": ["prevInsurerId", "gInsurerId"], "service": "motor_insurer",
                                 "payloadKeys": {"gInsurerId": "gInsurerId", "prevInsurerId": "gPrevInsId"},
                                 "responseKey": "code"} } },
       { "when": "DEFAULT", "then": "" }
     ]
   }$j$::jsonb,
   false, 0, '1.0', true, false, 'system', 'system', now(), now()),

  (md5('kotak-rollover-prev-ncb')::uuid::text, NULL,
   'bf55a922-22dc-5b90-af92-1065751d059a', 'd283fa5d-2809-498a-8f13-d92085ff8288',
   'product.prevPolicy.noClaimBonus', '17af23e2-7c41-4cec-8457-5a4c3b991dbb', NULL, false,
   $j\${
     "sourceType": "CONDITIONAL_LOGIC",
     "conditions": [
       { "when": "EQUALS", "field": "isPreviousNcbClaimed", "equals": "yes", "then": 0 },
       { "when": "NOT_EXISTS", "field": "ncbId", "then": 0 },
       { "when": "DEFAULT",
         "then": { "sourceType": "MASTER_TABLE_LOOKUP",
                   "resolver": { "type": "GRPC", "method": "GetInsurerKeyValueByPolicy",
                                 "params": ["ncbId", "gInsurerId"], "service": "motor_insurer",
                                 "payloadKeys": {"ncbId": "baseKvsId", "gInsurerId": "gInsurerId"},
                                 "responseKey": "code"} } }
     ]
   }$j$::jsonb,
   false, 0, '1.0', true, false, 'system', 'system', now(), now())
ON CONFLICT (id) DO UPDATE SET
  external_field_path = EXCLUDED.external_field_path,
  mapping_config      = EXCLUDED.mapping_config,
  is_active = true, is_deleted = false, updated_at = now();
`,
  },
  {
    db: 'api',
    name: '39 yearOfManufacture (v1)',
    sql: `
UPDATE field_mappings
SET mapping_config = $j$
{
  "sourceType": "USER_INPUT",
  "sourcePath": "registrationDate",
  "transformFn": { "type": "date_format", "format": "YYYY" }
}$j$::jsonb,
    is_active = true,
    is_deleted = false,
    updated_at = now()
WHERE id = '3c84c68e-4232-56a1-bbca-dd33ee42596e';
`,
  },
  {
    db: 'api',
    name: '40 prevPolicy.expiryDate conditional',
    sql: `
UPDATE field_mappings
SET mapping_config = $j$
{
  "sourceType": "CONDITIONAL_LOGIC",
  "conditions": [
    { "when": "EXISTS", "field": "tpExpiryDate",
      "then": { "sourceType": "USER_INPUT", "sourcePath": "tpExpiryDate",
                "transformFn": { "type": "date_format", "format": "YYYY-MM-DD" } } },
    { "when": "DEFAULT", "then": "" }
  ]
}$j$::jsonb,
    is_active = true,
    is_deleted = false,
    updated_at = now()
WHERE i_registry_id = 'bf55a922-22dc-5b90-af92-1065751d059a'
  AND data_direction_id = '17af23e2-7c41-4cec-8457-5a4c3b991dbb'
  AND external_field_path = 'product.prevPolicy.expiryDate';
`,
  },
  {
    db: 'api',
    name: '41 yearOfManufacture (final)',
    sql: `
UPDATE field_mappings
SET mapping_config = $j$
{
  "sourceType": "USER_INPUT",
  "sourcePath": "registrationDate",
  "transformFn": { "type": "split", "separator": "-", "index": 0 }
}$j$::jsonb,
    is_active = true,
    is_deleted = false,
    updated_at = now()
WHERE id = '3c84c68e-4232-56a1-bbca-dd33ee42596e';
`,
  },
  {
    db: 'api',
    name: '42 activate prevPolicy rows',
    sql: `
UPDATE field_mappings
SET is_active = true, updated_at = now()
WHERE i_registry_id = 'bf55a922-22dc-5b90-af92-1065751d059a'
  AND data_direction_id = '17af23e2-7c41-4cec-8457-5a4c3b991dbb'
  AND external_field_path LIKE 'product.prevPolicy.%';
`,
  },
  {
    db: 'api',
    name: '43 prevPolicy NCB conditional',
    sql: `
UPDATE field_mappings
SET mapping_config = $j$
{
  "sourceType": "CONDITIONAL_LOGIC",
  "conditions": [
    { "when": "EQUALS", "field": "isPreviousNcbClaimed", "equals": "yes", "then": 0 },
    { "when": "NOT_EXISTS", "field": "ncbId", "then": 0 },
    { "when": "DEFAULT",
      "then": { "sourceType": "MASTER_TABLE_LOOKUP",
                "resolver": { "type": "GRPC", "method": "GetInsurerKeyValueByPolicy",
                              "params": ["ncbId", "gInsurerId"], "service": "motor_insurer",
                              "payloadKeys": {"ncbId": "baseKvsId", "gInsurerId": "gInsurerId"},
                              "responseKey": "code"},
                "transformFn": { "type": "currency_to_number", "decimals": 0 } } }
  ]
}$j$::jsonb,
    is_active = true,
    is_deleted = false,
    updated_at = now()
WHERE i_registry_id = 'bf55a922-22dc-5b90-af92-1065751d059a'
  AND data_direction_id = '17af23e2-7c41-4cec-8457-5a4c3b991dbb'
  AND external_field_path = 'product.prevPolicy.noClaimBonus';
`,
  },
  {
    db: 'api',
    name: '44 productCode conditional (SATP)',
    sql: `
UPDATE field_mappings
SET mapping_config = $j$
{
  "sourceType": "CONDITIONAL_LOGIC",
  "conditions": [
    { "when": "EQUALS", "field": "policyTypeKeyName", "equals": "SATP", "then": "1013" },
    { "when": "EQUALS", "field": "businessKeyName", "equals": "Roll Over", "then": "1011" },
    { "when": "DEFAULT", "then": "1063" }
  ]
}$j$::jsonb,
    updated_at = now()
WHERE id = '9f2600ea-885d-5a3e-8f80-15bfd04721c6';
`,
  },
  {
    db: 'api',
    name: '45 CPA selectable',
    sql: `
-- 1) switch off the 4 fixed CPA rows
UPDATE field_mappings
SET is_active = false, is_deleted = true, updated_at = now()
WHERE i_registry_id = 'bf55a922-22dc-5b90-af92-1065751d059a'
  AND data_direction_id = '17af23e2-7c41-4cec-8457-5a4c3b991dbb'
  AND external_field_path LIKE 'plan.coverages[0]%';

-- 2) one mapping: CPA by default, nothing when the user unticks it
INSERT INTO field_mappings
  (id, field_id, i_registry_id, api_category_id, external_field_path, data_direction_id,
   transform_fn_id, is_external_only_field, mapping_config,
   is_array_mapping, array_depth, version, is_active, is_deleted,
   created_by, updated_by, created_at, updated_at)
VALUES
  (md5('kotak-cpa-selectable')::uuid::text, NULL,
   'bf55a922-22dc-5b90-af92-1065751d059a', 'd283fa5d-2809-498a-8f13-d92085ff8288',
   'plan.coverages', '17af23e2-7c41-4cec-8457-5a4c3b991dbb', NULL, false,
   $j\${
     "sourceType": "CONDITIONAL_LOGIC",
     "conditions": [
       { "when": "EQUALS", "field": "CPACover", "equals": false, "then": [] },
       { "when": "DEFAULT",
         "then": [ { "coverageCode": "CPA",
                     "params": [ { "paramId": "Tenure", "paramValue": "1" } ],
                     "risks":  [ { "limit": 1500000 } ] } ] }
     ]
   }$j$::jsonb,
   false, 0, '1.0', true, false, 'system', 'system', now(), now())
ON CONFLICT (id) DO UPDATE SET
  mapping_config = EXCLUDED.mapping_config,
  is_active = true, is_deleted = false, updated_at = now();
`,
  },
  {
    db: 'api',
    name: '46 policyHolderType conditional',
    sql: `
UPDATE field_mappings
SET mapping_config = $j$
{
  "sourceType": "CONDITIONAL_LOGIC",
  "conditions": [
    { "when": "EQUALS", "field": "customerType", "equals": "Corporate", "then": "BUSINESS" },
    { "when": "DEFAULT", "then": "PERSON" }
  ]
}$j$::jsonb,
    is_active = true,
    is_deleted = false,
    updated_at = now()
WHERE i_registry_id    = 'bf55a922-22dc-5b90-af92-1065751d059a'     -- Kotak
  AND data_direction_id = '17af23e2-7c41-4cec-8457-5a4c3b991dbb'    -- request
  AND external_field_path = 'policyHolder.policyHolderType';
`,
  },
  {
    db: 'orch',
    name: '60 workflow step + binding + insurer config',
    sql: `
INSERT INTO workflow_steps
  (id, workflow_dictionary_id, step_code, step_name, step_type_id, step_order, is_parallel, is_optional,
   is_active, is_deleted, created_by, updated_by, created_at, updated_at)
VALUES
  ('480d64a7-bb2d-5b02-999f-8feda2761800', 'f192f2e9-ce3c-40ff-b9b5-8136b00c06b1', 'KOTAK_QUOTE_API_CALL', 'Kotak Motor Quote API Call',
   '9a1b2c44-4d11-4b0b-a111-3eab90102021', 1, true, false, true, false, 'system', 'system', now(), now())
ON CONFLICT (id) DO UPDATE SET step_name = EXCLUDED.step_name, is_active = true, is_deleted = false, updated_at = now();

INSERT INTO workflow_bindings
  (id, workflow_step_id, binding_type_id, binding_id, environment_id,
   is_active, is_deleted, created_by, updated_by, created_at, updated_at)
VALUES
  ('9448d271-96ba-549f-8d3b-d2bd5d0b9fb6', '480d64a7-bb2d-5b02-999f-8feda2761800', 'a1c9b001-1f55-4f12-9a21-5aef10204041', '38a41e48-a489-5a79-bfa5-e729570f4e1b',
   '18bbb0bb-828f-4bed-9d3e-cf9d1fb4d8bd', true, false, 'system', 'system', now(), now())
ON CONFLICT (id) DO UPDATE SET binding_id = EXCLUDED.binding_id, is_active = true, is_deleted = false, updated_at = now();

INSERT INTO insurer_workflow_config
  (id, i_registry_id, workflow_id, workflow_step_id,
   is_active, is_deleted, created_by, updated_by, created_at, updated_at)
VALUES
  ('248b24ea-2fbf-584e-ad1b-d14d03edaaa4', 'bf55a922-22dc-5b90-af92-1065751d059a', 'f192f2e9-ce3c-40ff-b9b5-8136b00c06b1', '480d64a7-bb2d-5b02-999f-8feda2761800',
   true, false, 'system', 'system', now(), now())
ON CONFLICT (id) DO UPDATE SET workflow_step_id = EXCLUDED.workflow_step_id, is_active = true, is_deleted = false, updated_at = now();
`,
  },
  {
    db: 'insurelogist',
    name: '70 rc_vehicle test row MH01BG8910 (optional)',
    sql: `
DO $rc$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM public.rc_vehicle WHERE registration_no = 'MH01BG8910') THEN
  INSERT INTO public.rc_vehicle
  (id, registration_no, registration_date, rto_code, state_code, state_name,
   make_name_vahan, model_name_vahan, fuel_description,
   manufacture_month, manufacture_year, cubic_capacity, seating_capacity,
   m_rto_id, m_make_id, m_model_id, m_variant_id,
   is_active, is_deleted, created_by, created_at, updated_at)
VALUES
  (gen_random_uuid()::text, 'MH01BG8910', '2017-06-08', 'MH01', 'MH', 'Maharashtra',
   'MARUTI SUZUKI INDIA LTD', 'ALTO 800 LXI', 'PETROL',
   6, 2017, 796, 5,
   'rto-mh01-g3ew0bkt97-9',
   'dfe9bf5a-b5d4-4d48-8bda-90a64e36e066',
   '6a4e3275-b362-486c-9c2d-9ab4750e9ccb',
   'e5654f5f-3eff-4b58-af13-c9cb97654f7c',
   true, false, 'system', now(), now());
  END IF;
END
$rc$;
`,
  },
  {
    db: 'api',
    name: '80 policyHolderType Corporate -> BUSINESS',
    sql: `
UPDATE field_mappings
SET mapping_config = $j$
{
  "sourceType": "CONDITIONAL_LOGIC",
  "conditions": [
    { "when": "EQUALS", "field": "customerType", "equals": "Corporate", "then": "BUSINESS" },
    { "when": "DEFAULT", "then": "PERSON" }
  ]
}$j$::jsonb,
    is_active = true,
    is_deleted = false,
    updated_at = now()
WHERE i_registry_id    = 'bf55a922-22dc-5b90-af92-1065751d059a'     -- Kotak
  AND data_direction_id = '17af23e2-7c41-4cec-8457-5a4c3b991dbb'    -- request
  AND external_field_path = 'policyHolder.policyHolderType';
`,
  },
  {
    db: 'api',
    name: '81 plan.coverages conditional (CPA / IMT_29)',
    sql: `
UPDATE field_mappings
SET mapping_config = '{
      "sourceType": "CONDITIONAL_LOGIC",
      "conditions": [
        { "when": "EQUALS", "field": "customerType", "equals": "Corporate",
          "then": [ { "coverageCode": "IMT_29",
                      "params": [ { "paramId": "No of Persons", "paramValue": "1" } ],
                      "risks":  [ { "limit": 0 } ] } ] },
        { "when": "EQUALS", "field": "CPACover", "equals": false, "then": [] },
        { "when": "DEFAULT",
          "then": [ { "coverageCode": "CPA",
                      "params": [ { "paramId": "Tenure", "paramValue": "1" } ],
                      "risks":  [ { "limit": 1500000 } ] } ] }
      ]
    }'::jsonb,
    is_active = true,
    is_deleted = false,
    updated_at = now()
WHERE i_registry_id      = 'bf55a922-22dc-5b90-af92-1065751d059a'   -- Kotak
  AND data_direction_id  = '17af23e2-7c41-4cec-8457-5a4c3b991dbb'   -- request
  AND external_field_path = 'plan.coverages';
`,
  },
  {
    db: 'master',
    name: '82 general_addon (10 add-ons) + product map',
    sql: `
INSERT INTO general_addon
  (id, name, description, auto_apply, mandatory, config, is_active, is_deleted,
   created_by, updated_by, created_at, updated_at, motor_category_id, is_previous_policy, category_id, is_general)
VALUES
  (md5('kotak-gen-addon-EMP')::uuid::text, 'EMI Protect', 'EMI Protect', false, false, $j\${"fieldType": "MULTI_INPUT", "params": [{"key": "amt", "label": "EMI amount", "inputType": "number", "min": 1}, {"key": "noOfEmi", "label": "Number of EMIs", "inputType": "select", "options": [1, 2, 3, 4, 5]}]}$j$::jsonb, true, false, 'system', 'system', now(), now(), '8acf3faf-2860-45a1-83ce-f11624efea9f', false, NULL, false),
  (md5('kotak-gen-addon-CCR')::uuid::text, 'Courtesy Car Reimbursement', 'Courtesy Car Reimbursement', false, false, $j\${"fieldType": "MULTI_INPUT", "params": [{"key": "perDayAmt", "label": "Per day amount", "inputType": "select", "options": [500, 1000, 1500, 2000, 2500, 3000, 3500, 4000, 4500, 5000]}, {"key": "noOfDays", "label": "Number of days", "inputType": "select", "options": [10, 15, 20, 25, 30]}]}$j$::jsonb, true, false, 'system', 'system', now(), now(), '8acf3faf-2860-45a1-83ce-f11624efea9f', false, NULL, false),
  (md5('kotak-gen-addon-EMH')::uuid::text, 'Emergency Hotel and Taxi Expenses', 'Emergency Hotel and Taxi Expenses', false, false, $j\${"fieldType": "MULTI_INPUT", "params": [{"key": "limit", "label": "Sum insured", "inputType": "select", "options": [10000, 25000, 50000, 75000, 100000]}]}$j$::jsonb, true, false, 'system', 'system', now(), now(), '8acf3faf-2860-45a1-83ce-f11624efea9f', false, NULL, false),
  (md5('kotak-gen-addon-HCB')::uuid::text, 'Hospital Cash Benefit', 'Hospital Cash Benefit', false, false, $j\${"fieldType": "MULTI_INPUT", "params": [{"key": "perDayAmt", "label": "Per day amount", "inputType": "select", "options": [500, 1000, 2000]}, {"key": "noOfDays", "label": "Number of days", "inputType": "select", "options": [10, 15, 20, 30]}, {"key": "optedFor", "label": "Opted for", "inputType": "select", "options": ["All", "Owner Driver"]}]}$j$::jsonb, true, false, 'system', 'system', now(), now(), '8acf3faf-2860-45a1-83ce-f11624efea9f', false, NULL, false),
  (md5('kotak-gen-addon-APA')::uuid::text, 'Additional Personal Accident cover for unnamed', 'Additional Personal Accident cover for unnamed', false, false, $j\${"fieldType": "MULTI_INPUT", "requires": ["UPPA"], "params": [{"key": "limit", "label": "Sum insured", "inputType": "select", "options": [500000, 1000000, 1500000]}]}$j$::jsonb, true, false, 'system', 'system', now(), now(), '8acf3faf-2860-45a1-83ce-f11624efea9f', false, NULL, false),
  (md5('kotak-gen-addon-ACPA')::uuid::text, 'Additional CPA', 'Additional CPA', false, false, $j\${"fieldType": "MULTI_INPUT", "requires": ["CPA"], "params": [{"key": "limit", "label": "Sum insured", "inputType": "select", "options": [500000, 1000000, 1500000]}]}$j$::jsonb, true, false, 'system', 'system', now(), now(), '8acf3faf-2860-45a1-83ce-f11624efea9f', false, NULL, false),
  (md5('kotak-gen-addon-PAYUD')::uuid::text, 'Pay As You Drive', 'Pay As You Drive', false, false, $j\${"fieldType": "MULTI_INPUT", "params": [{"key": "km", "label": "Kilometres", "inputType": "select", "options": [1000, 2000, 2500, 5000, 7500, 10000, 12500, 15000]}]}$j$::jsonb, true, false, 'system', 'system', now(), now(), '8acf3faf-2860-45a1-83ce-f11624efea9f', false, NULL, false),
  (md5('kotak-gen-addon-EVP')::uuid::text, 'Electric Vehicle Protect', 'Electric Vehicle Protect', false, false, $j\${"fieldType": "MULTI_INPUT", "params": [{"key": "evpOpted", "label": "Cover opted", "inputType": "select", "options": ["All", "MB", "BC_A", "BCC", "BCF", "BCA", "MC_A", "MCC", "MCF", "MCA", "MBCC", "MBCF", "MBCA"]}, {"key": "evPip", "label": "EV_P PIP", "inputType": "select", "options": ["Yes", "No"]}]}$j$::jsonb, true, false, 'system', 'system', now(), now(), '8acf3faf-2860-45a1-83ce-f11624efea9f', false, NULL, false),
  (md5('kotak-gen-addon-CPP')::uuid::text, 'Clutch Protect', 'Clutch Protect', false, false, NULL, true, false, 'system', 'system', now(), now(), '8acf3faf-2860-45a1-83ce-f11624efea9f', false, NULL, false),
  (md5('kotak-gen-addon-VDP')::uuid::text, 'Voluntary Deductible Protect', 'Voluntary Deductible Protect', false, false, NULL, true, false, 'system', 'system', now(), now(), '8acf3faf-2860-45a1-83ce-f11624efea9f', false, NULL, false)
ON CONFLICT (id) DO UPDATE SET
  name = EXCLUDED.name, description = EXCLUDED.description, config = EXCLUDED.config,
  motor_category_id = EXCLUDED.motor_category_id, is_active = true, is_deleted = false, updated_at = now();

INSERT INTO general_product_addon_map
  (id, product_id, addon_id, policy_type_id, is_active, is_deleted, created_by, updated_by, created_at, updated_at)
VALUES
  (md5('kotak-gen-addon-map-EMP-comp')::uuid::text, '683ce302-7eae-404c-ae21-21059d07a283', md5('kotak-gen-addon-EMP')::uuid::text, '1a0f3c10-1a1a-4f01-9a11-001a2b3c1011', true, false, 'system', 'system', now(), now()),
  (md5('kotak-gen-addon-map-EMP-bundle')::uuid::text, '683ce302-7eae-404c-ae21-21059d07a283', md5('kotak-gen-addon-EMP')::uuid::text, 'bc3b72e0-1362-4ae6-abda-0e8419738a45', true, false, 'system', 'system', now(), now()),
  (md5('kotak-gen-addon-map-CCR-comp')::uuid::text, '683ce302-7eae-404c-ae21-21059d07a283', md5('kotak-gen-addon-CCR')::uuid::text, '1a0f3c10-1a1a-4f01-9a11-001a2b3c1011', true, false, 'system', 'system', now(), now()),
  (md5('kotak-gen-addon-map-CCR-bundle')::uuid::text, '683ce302-7eae-404c-ae21-21059d07a283', md5('kotak-gen-addon-CCR')::uuid::text, 'bc3b72e0-1362-4ae6-abda-0e8419738a45', true, false, 'system', 'system', now(), now()),
  (md5('kotak-gen-addon-map-EMH-comp')::uuid::text, '683ce302-7eae-404c-ae21-21059d07a283', md5('kotak-gen-addon-EMH')::uuid::text, '1a0f3c10-1a1a-4f01-9a11-001a2b3c1011', true, false, 'system', 'system', now(), now()),
  (md5('kotak-gen-addon-map-EMH-bundle')::uuid::text, '683ce302-7eae-404c-ae21-21059d07a283', md5('kotak-gen-addon-EMH')::uuid::text, 'bc3b72e0-1362-4ae6-abda-0e8419738a45', true, false, 'system', 'system', now(), now()),
  (md5('kotak-gen-addon-map-HCB-comp')::uuid::text, '683ce302-7eae-404c-ae21-21059d07a283', md5('kotak-gen-addon-HCB')::uuid::text, '1a0f3c10-1a1a-4f01-9a11-001a2b3c1011', true, false, 'system', 'system', now(), now()),
  (md5('kotak-gen-addon-map-HCB-bundle')::uuid::text, '683ce302-7eae-404c-ae21-21059d07a283', md5('kotak-gen-addon-HCB')::uuid::text, 'bc3b72e0-1362-4ae6-abda-0e8419738a45', true, false, 'system', 'system', now(), now()),
  (md5('kotak-gen-addon-map-APA-comp')::uuid::text, '683ce302-7eae-404c-ae21-21059d07a283', md5('kotak-gen-addon-APA')::uuid::text, '1a0f3c10-1a1a-4f01-9a11-001a2b3c1011', true, false, 'system', 'system', now(), now()),
  (md5('kotak-gen-addon-map-APA-bundle')::uuid::text, '683ce302-7eae-404c-ae21-21059d07a283', md5('kotak-gen-addon-APA')::uuid::text, 'bc3b72e0-1362-4ae6-abda-0e8419738a45', true, false, 'system', 'system', now(), now()),
  (md5('kotak-gen-addon-map-ACPA-comp')::uuid::text, '683ce302-7eae-404c-ae21-21059d07a283', md5('kotak-gen-addon-ACPA')::uuid::text, '1a0f3c10-1a1a-4f01-9a11-001a2b3c1011', true, false, 'system', 'system', now(), now()),
  (md5('kotak-gen-addon-map-ACPA-bundle')::uuid::text, '683ce302-7eae-404c-ae21-21059d07a283', md5('kotak-gen-addon-ACPA')::uuid::text, 'bc3b72e0-1362-4ae6-abda-0e8419738a45', true, false, 'system', 'system', now(), now()),
  (md5('kotak-gen-addon-map-PAYUD-comp')::uuid::text, '683ce302-7eae-404c-ae21-21059d07a283', md5('kotak-gen-addon-PAYUD')::uuid::text, '1a0f3c10-1a1a-4f01-9a11-001a2b3c1011', true, false, 'system', 'system', now(), now()),
  (md5('kotak-gen-addon-map-PAYUD-bundle')::uuid::text, '683ce302-7eae-404c-ae21-21059d07a283', md5('kotak-gen-addon-PAYUD')::uuid::text, 'bc3b72e0-1362-4ae6-abda-0e8419738a45', true, false, 'system', 'system', now(), now()),
  (md5('kotak-gen-addon-map-EVP-comp')::uuid::text, '683ce302-7eae-404c-ae21-21059d07a283', md5('kotak-gen-addon-EVP')::uuid::text, '1a0f3c10-1a1a-4f01-9a11-001a2b3c1011', true, false, 'system', 'system', now(), now()),
  (md5('kotak-gen-addon-map-EVP-bundle')::uuid::text, '683ce302-7eae-404c-ae21-21059d07a283', md5('kotak-gen-addon-EVP')::uuid::text, 'bc3b72e0-1362-4ae6-abda-0e8419738a45', true, false, 'system', 'system', now(), now()),
  (md5('kotak-gen-addon-map-CPP-comp')::uuid::text, '683ce302-7eae-404c-ae21-21059d07a283', md5('kotak-gen-addon-CPP')::uuid::text, '1a0f3c10-1a1a-4f01-9a11-001a2b3c1011', true, false, 'system', 'system', now(), now()),
  (md5('kotak-gen-addon-map-CPP-bundle')::uuid::text, '683ce302-7eae-404c-ae21-21059d07a283', md5('kotak-gen-addon-CPP')::uuid::text, 'bc3b72e0-1362-4ae6-abda-0e8419738a45', true, false, 'system', 'system', now(), now()),
  (md5('kotak-gen-addon-map-VDP-comp')::uuid::text, '683ce302-7eae-404c-ae21-21059d07a283', md5('kotak-gen-addon-VDP')::uuid::text, '1a0f3c10-1a1a-4f01-9a11-001a2b3c1011', true, false, 'system', 'system', now(), now()),
  (md5('kotak-gen-addon-map-VDP-bundle')::uuid::text, '683ce302-7eae-404c-ae21-21059d07a283', md5('kotak-gen-addon-VDP')::uuid::text, 'bc3b72e0-1362-4ae6-abda-0e8419738a45', true, false, 'system', 'system', now(), now())
ON CONFLICT (id) DO UPDATE SET is_active = true, is_deleted = false, updated_at = now();
`,
  },
  {
    db: 'motor',
    name: '83 insurer coverages/add-ons + maps',
    sql: `
INSERT INTO insurer_coverage
  (id, g_insurer_id, g_coverage_id, name, code, g_coverage_type_id, is_active, is_deleted, created_by, updated_by, created_at, updated_at)
VALUES
  (md5('kotak-ins-cov-UPPA')::uuid::text, '6c9f2bdb-d891-48d1-ab63-3ae95acdcca9', '61986aea-99f9-4ce0-903c-38a11de0c108', 'Unnamed Passenger IMT 16', 'UPPA', 'd9c82c43-a30a-4d5e-a5e2-264b294458ef', true, false, 'system', 'system', now(), now()),
  (md5('kotak-ins-cov-PDPA')::uuid::text, '6c9f2bdb-d891-48d1-ab63-3ae95acdcca9', '7028e1e0-60c3-46c2-8d7e-4f3b300b332d', 'Unnamed Passenger IMT 17 (PA for Paid Driver)', 'PDPA', 'd9c82c43-a30a-4d5e-a5e2-264b294458ef', true, false, 'system', 'system', now(), now()),
  (md5('kotak-ins-cov-IMT_28')::uuid::text, '6c9f2bdb-d891-48d1-ab63-3ae95acdcca9', 'ca8ec081-1699-42c7-9f80-8840631f152e', 'Legal Liability to Paid Driver IMT 28', 'IMT_28', '4b2ed49f-dc7a-4e5a-9197-2bd9b13c11cf', true, false, 'system', 'system', now(), now()),
  (md5('kotak-ins-cov-IMT_29')::uuid::text, '6c9f2bdb-d891-48d1-ab63-3ae95acdcca9', '471b545e-2d42-4325-bb8c-9a00f4db661a', 'Legal Liability to Employee IMT 29', 'IMT_29', '4b2ed49f-dc7a-4e5a-9197-2bd9b13c11cf', true, false, 'system', 'system', now(), now()),
  (md5('kotak-ins-cov-NED_Y1')::uuid::text, '6c9f2bdb-d891-48d1-ab63-3ae95acdcca9', '248c8b71-9d4a-4bc8-9187-4c52d15e4994', 'Non Electrical Accessories', 'NED_Y1', 'd9c82c43-a30a-4d5e-a5e2-264b294458ef', true, false, 'system', 'system', now(), now()),
  (md5('kotak-ins-cov-EA_Y1')::uuid::text, '6c9f2bdb-d891-48d1-ab63-3ae95acdcca9', '5e4b7f34-3660-4d37-a94d-011c3a47b819', 'Electrical Accessories', 'EA_Y1', 'd9c82c43-a30a-4d5e-a5e2-264b294458ef', true, false, 'system', 'system', now(), now()),
  (md5('kotak-ins-cov-BiFuel_OD_Y1')::uuid::text, '6c9f2bdb-d891-48d1-ab63-3ae95acdcca9', '0dd736fb-2de2-46a5-8c23-9984b6ff56f6', 'CNG/LPG External Kit', 'BiFuel_OD_Y1', '4b2ed49f-dc7a-4e5a-9197-2bd9b13c11cf', true, false, 'system', 'system', now(), now())
ON CONFLICT (id) DO UPDATE SET name = EXCLUDED.name, code = EXCLUDED.code, g_coverage_id = EXCLUDED.g_coverage_id,
  g_coverage_type_id = EXCLUDED.g_coverage_type_id, is_active = true, is_deleted = false, updated_at = now();

INSERT INTO insurer_coverage_map
  (id, g_product_id, g_policy_type_id, i_coverage_id, is_active, is_deleted, created_by, updated_by, created_at, updated_at)
VALUES
  (md5('kotak-icov-map-UPPA-1a0f3c10')::uuid::text, '683ce302-7eae-404c-ae21-21059d07a283', '1a0f3c10-1a1a-4f01-9a11-001a2b3c1011', md5('kotak-ins-cov-UPPA')::uuid::text, true, false, 'system', 'system', now(), now()),
  (md5('kotak-icov-map-UPPA-bc3b72e0')::uuid::text, '683ce302-7eae-404c-ae21-21059d07a283', 'bc3b72e0-1362-4ae6-abda-0e8419738a45', md5('kotak-ins-cov-UPPA')::uuid::text, true, false, 'system', 'system', now(), now()),
  (md5('kotak-icov-map-UPPA-a10b1c21')::uuid::text, '683ce302-7eae-404c-ae21-21059d07a283', 'a10b1c21-1111-4a11-9b11-001122334401', md5('kotak-ins-cov-UPPA')::uuid::text, true, false, 'system', 'system', now(), now()),
  (md5('kotak-icov-map-PDPA-1a0f3c10')::uuid::text, '683ce302-7eae-404c-ae21-21059d07a283', '1a0f3c10-1a1a-4f01-9a11-001a2b3c1011', md5('kotak-ins-cov-PDPA')::uuid::text, true, false, 'system', 'system', now(), now()),
  (md5('kotak-icov-map-PDPA-bc3b72e0')::uuid::text, '683ce302-7eae-404c-ae21-21059d07a283', 'bc3b72e0-1362-4ae6-abda-0e8419738a45', md5('kotak-ins-cov-PDPA')::uuid::text, true, false, 'system', 'system', now(), now()),
  (md5('kotak-icov-map-PDPA-a10b1c21')::uuid::text, '683ce302-7eae-404c-ae21-21059d07a283', 'a10b1c21-1111-4a11-9b11-001122334401', md5('kotak-ins-cov-PDPA')::uuid::text, true, false, 'system', 'system', now(), now()),
  (md5('kotak-icov-map-IMT_28-1a0f3c10')::uuid::text, '683ce302-7eae-404c-ae21-21059d07a283', '1a0f3c10-1a1a-4f01-9a11-001a2b3c1011', md5('kotak-ins-cov-IMT_28')::uuid::text, true, false, 'system', 'system', now(), now()),
  (md5('kotak-icov-map-IMT_28-bc3b72e0')::uuid::text, '683ce302-7eae-404c-ae21-21059d07a283', 'bc3b72e0-1362-4ae6-abda-0e8419738a45', md5('kotak-ins-cov-IMT_28')::uuid::text, true, false, 'system', 'system', now(), now()),
  (md5('kotak-icov-map-IMT_28-a10b1c21')::uuid::text, '683ce302-7eae-404c-ae21-21059d07a283', 'a10b1c21-1111-4a11-9b11-001122334401', md5('kotak-ins-cov-IMT_28')::uuid::text, true, false, 'system', 'system', now(), now()),
  (md5('kotak-icov-map-IMT_29-1a0f3c10')::uuid::text, '683ce302-7eae-404c-ae21-21059d07a283', '1a0f3c10-1a1a-4f01-9a11-001a2b3c1011', md5('kotak-ins-cov-IMT_29')::uuid::text, true, false, 'system', 'system', now(), now()),
  (md5('kotak-icov-map-IMT_29-bc3b72e0')::uuid::text, '683ce302-7eae-404c-ae21-21059d07a283', 'bc3b72e0-1362-4ae6-abda-0e8419738a45', md5('kotak-ins-cov-IMT_29')::uuid::text, true, false, 'system', 'system', now(), now()),
  (md5('kotak-icov-map-IMT_29-a10b1c21')::uuid::text, '683ce302-7eae-404c-ae21-21059d07a283', 'a10b1c21-1111-4a11-9b11-001122334401', md5('kotak-ins-cov-IMT_29')::uuid::text, true, false, 'system', 'system', now(), now()),
  (md5('kotak-icov-map-NED_Y1-1a0f3c10')::uuid::text, '683ce302-7eae-404c-ae21-21059d07a283', '1a0f3c10-1a1a-4f01-9a11-001a2b3c1011', md5('kotak-ins-cov-NED_Y1')::uuid::text, true, false, 'system', 'system', now(), now()),
  (md5('kotak-icov-map-NED_Y1-bc3b72e0')::uuid::text, '683ce302-7eae-404c-ae21-21059d07a283', 'bc3b72e0-1362-4ae6-abda-0e8419738a45', md5('kotak-ins-cov-NED_Y1')::uuid::text, true, false, 'system', 'system', now(), now()),
  (md5('kotak-icov-map-NED_Y1-550e8400')::uuid::text, '683ce302-7eae-404c-ae21-21059d07a283', '550e8400-e29b-41d4-a716-446655440000', md5('kotak-ins-cov-NED_Y1')::uuid::text, true, false, 'system', 'system', now(), now()),
  (md5('kotak-icov-map-EA_Y1-1a0f3c10')::uuid::text, '683ce302-7eae-404c-ae21-21059d07a283', '1a0f3c10-1a1a-4f01-9a11-001a2b3c1011', md5('kotak-ins-cov-EA_Y1')::uuid::text, true, false, 'system', 'system', now(), now()),
  (md5('kotak-icov-map-EA_Y1-bc3b72e0')::uuid::text, '683ce302-7eae-404c-ae21-21059d07a283', 'bc3b72e0-1362-4ae6-abda-0e8419738a45', md5('kotak-ins-cov-EA_Y1')::uuid::text, true, false, 'system', 'system', now(), now()),
  (md5('kotak-icov-map-EA_Y1-550e8400')::uuid::text, '683ce302-7eae-404c-ae21-21059d07a283', '550e8400-e29b-41d4-a716-446655440000', md5('kotak-ins-cov-EA_Y1')::uuid::text, true, false, 'system', 'system', now(), now()),
  (md5('kotak-icov-map-BiFuel_OD_Y1-1a0f3c10')::uuid::text, '683ce302-7eae-404c-ae21-21059d07a283', '1a0f3c10-1a1a-4f01-9a11-001a2b3c1011', md5('kotak-ins-cov-BiFuel_OD_Y1')::uuid::text, true, false, 'system', 'system', now(), now()),
  (md5('kotak-icov-map-BiFuel_OD_Y1-bc3b72e0')::uuid::text, '683ce302-7eae-404c-ae21-21059d07a283', 'bc3b72e0-1362-4ae6-abda-0e8419738a45', md5('kotak-ins-cov-BiFuel_OD_Y1')::uuid::text, true, false, 'system', 'system', now(), now()),
  (md5('kotak-icov-map-BiFuel_OD_Y1-a10b1c21')::uuid::text, '683ce302-7eae-404c-ae21-21059d07a283', 'a10b1c21-1111-4a11-9b11-001122334401', md5('kotak-ins-cov-BiFuel_OD_Y1')::uuid::text, true, false, 'system', 'system', now(), now()),
  (md5('kotak-icov-map-BiFuel_OD_Y1-550e8400')::uuid::text, '683ce302-7eae-404c-ae21-21059d07a283', '550e8400-e29b-41d4-a716-446655440000', md5('kotak-ins-cov-BiFuel_OD_Y1')::uuid::text, true, false, 'system', 'system', now(), now())
ON CONFLICT (id) DO UPDATE SET is_active = true, is_deleted = false, updated_at = now();

INSERT INTO insurer_addon
  (id, g_insurer_id, g_addon_id, name, code, config, is_active, is_deleted, created_by, updated_by, created_at, updated_at)
VALUES
  (md5('kotak-ins-addon-EMP')::uuid::text, '6c9f2bdb-d891-48d1-ab63-3ae95acdcca9', md5('kotak-gen-addon-EMP')::uuid::text, 'EMI Protect', 'EMP', NULL, true, false, 'system', 'system', now(), now()),
  (md5('kotak-ins-addon-CCR')::uuid::text, '6c9f2bdb-d891-48d1-ab63-3ae95acdcca9', md5('kotak-gen-addon-CCR')::uuid::text, 'Courtesy Car Reimbursement', 'CCR', NULL, true, false, 'system', 'system', now(), now()),
  (md5('kotak-ins-addon-EMH')::uuid::text, '6c9f2bdb-d891-48d1-ab63-3ae95acdcca9', md5('kotak-gen-addon-EMH')::uuid::text, 'Emergency Hotel and Taxi Expenses', 'EMH', NULL, true, false, 'system', 'system', now(), now()),
  (md5('kotak-ins-addon-HCB')::uuid::text, '6c9f2bdb-d891-48d1-ab63-3ae95acdcca9', md5('kotak-gen-addon-HCB')::uuid::text, 'Hospital Cash Benefit', 'HCB', NULL, true, false, 'system', 'system', now(), now()),
  (md5('kotak-ins-addon-APA')::uuid::text, '6c9f2bdb-d891-48d1-ab63-3ae95acdcca9', md5('kotak-gen-addon-APA')::uuid::text, 'Additional Personal Accident cover for unnamed', 'APA', NULL, true, false, 'system', 'system', now(), now()),
  (md5('kotak-ins-addon-ACPA')::uuid::text, '6c9f2bdb-d891-48d1-ab63-3ae95acdcca9', md5('kotak-gen-addon-ACPA')::uuid::text, 'Additional CPA', 'ACPA', NULL, true, false, 'system', 'system', now(), now()),
  (md5('kotak-ins-addon-PAYUD')::uuid::text, '6c9f2bdb-d891-48d1-ab63-3ae95acdcca9', md5('kotak-gen-addon-PAYUD')::uuid::text, 'Pay As You Drive', 'PAYUD', NULL, true, false, 'system', 'system', now(), now()),
  (md5('kotak-ins-addon-EVP')::uuid::text, '6c9f2bdb-d891-48d1-ab63-3ae95acdcca9', md5('kotak-gen-addon-EVP')::uuid::text, 'Electric Vehicle Protect', 'EVP', NULL, true, false, 'system', 'system', now(), now()),
  (md5('kotak-ins-addon-CPP')::uuid::text, '6c9f2bdb-d891-48d1-ab63-3ae95acdcca9', md5('kotak-gen-addon-CPP')::uuid::text, 'Clutch Protect', 'CPP', NULL, true, false, 'system', 'system', now(), now()),
  (md5('kotak-ins-addon-VDP')::uuid::text, '6c9f2bdb-d891-48d1-ab63-3ae95acdcca9', md5('kotak-gen-addon-VDP')::uuid::text, 'Voluntary Deductible Protect', 'VDP', NULL, true, false, 'system', 'system', now(), now()),
  (md5('kotak-ins-addon-ATC')::uuid::text, '6c9f2bdb-d891-48d1-ab63-3ae95acdcca9', 'c0bea10a-341a-4d5f-8cc0-c7da52947d4d', 'Additional Towing Charges', 'ATC', NULL, true, false, 'system', 'system', now(), now()),
  (md5('kotak-ins-addon-DCA')::uuid::text, '6c9f2bdb-d891-48d1-ab63-3ae95acdcca9', '01180ba3-01da-4c23-813b-d18112b49303', 'Daily Car Allowance', 'DCA', NULL, true, false, 'system', 'system', now(), now())
ON CONFLICT (id) DO UPDATE SET name = EXCLUDED.name, code = EXCLUDED.code, g_addon_id = EXCLUDED.g_addon_id,
  is_active = true, is_deleted = false, updated_at = now();

INSERT INTO insurer_addon_map
  (id, g_product_id, g_sub_product_id, g_policy_type_id, i_addon_id, i_plan_variant_id, is_active, is_deleted, created_by, updated_by, created_at, updated_at)
VALUES
  (md5('kotak-iaddon-map-EMP-comp')::uuid::text, '683ce302-7eae-404c-ae21-21059d07a283', NULL, '1a0f3c10-1a1a-4f01-9a11-001a2b3c1011', md5('kotak-ins-addon-EMP')::uuid::text, NULL, true, false, 'system', 'system', now(), now()),
  (md5('kotak-iaddon-map-EMP-bundle')::uuid::text, '683ce302-7eae-404c-ae21-21059d07a283', NULL, 'bc3b72e0-1362-4ae6-abda-0e8419738a45', md5('kotak-ins-addon-EMP')::uuid::text, NULL, true, false, 'system', 'system', now(), now()),
  (md5('kotak-iaddon-map-CCR-comp')::uuid::text, '683ce302-7eae-404c-ae21-21059d07a283', NULL, '1a0f3c10-1a1a-4f01-9a11-001a2b3c1011', md5('kotak-ins-addon-CCR')::uuid::text, NULL, true, false, 'system', 'system', now(), now()),
  (md5('kotak-iaddon-map-CCR-bundle')::uuid::text, '683ce302-7eae-404c-ae21-21059d07a283', NULL, 'bc3b72e0-1362-4ae6-abda-0e8419738a45', md5('kotak-ins-addon-CCR')::uuid::text, NULL, true, false, 'system', 'system', now(), now()),
  (md5('kotak-iaddon-map-EMH-comp')::uuid::text, '683ce302-7eae-404c-ae21-21059d07a283', NULL, '1a0f3c10-1a1a-4f01-9a11-001a2b3c1011', md5('kotak-ins-addon-EMH')::uuid::text, NULL, true, false, 'system', 'system', now(), now()),
  (md5('kotak-iaddon-map-EMH-bundle')::uuid::text, '683ce302-7eae-404c-ae21-21059d07a283', NULL, 'bc3b72e0-1362-4ae6-abda-0e8419738a45', md5('kotak-ins-addon-EMH')::uuid::text, NULL, true, false, 'system', 'system', now(), now()),
  (md5('kotak-iaddon-map-HCB-comp')::uuid::text, '683ce302-7eae-404c-ae21-21059d07a283', NULL, '1a0f3c10-1a1a-4f01-9a11-001a2b3c1011', md5('kotak-ins-addon-HCB')::uuid::text, NULL, true, false, 'system', 'system', now(), now()),
  (md5('kotak-iaddon-map-HCB-bundle')::uuid::text, '683ce302-7eae-404c-ae21-21059d07a283', NULL, 'bc3b72e0-1362-4ae6-abda-0e8419738a45', md5('kotak-ins-addon-HCB')::uuid::text, NULL, true, false, 'system', 'system', now(), now()),
  (md5('kotak-iaddon-map-APA-comp')::uuid::text, '683ce302-7eae-404c-ae21-21059d07a283', NULL, '1a0f3c10-1a1a-4f01-9a11-001a2b3c1011', md5('kotak-ins-addon-APA')::uuid::text, NULL, true, false, 'system', 'system', now(), now()),
  (md5('kotak-iaddon-map-APA-bundle')::uuid::text, '683ce302-7eae-404c-ae21-21059d07a283', NULL, 'bc3b72e0-1362-4ae6-abda-0e8419738a45', md5('kotak-ins-addon-APA')::uuid::text, NULL, true, false, 'system', 'system', now(), now()),
  (md5('kotak-iaddon-map-ACPA-comp')::uuid::text, '683ce302-7eae-404c-ae21-21059d07a283', NULL, '1a0f3c10-1a1a-4f01-9a11-001a2b3c1011', md5('kotak-ins-addon-ACPA')::uuid::text, NULL, true, false, 'system', 'system', now(), now()),
  (md5('kotak-iaddon-map-ACPA-bundle')::uuid::text, '683ce302-7eae-404c-ae21-21059d07a283', NULL, 'bc3b72e0-1362-4ae6-abda-0e8419738a45', md5('kotak-ins-addon-ACPA')::uuid::text, NULL, true, false, 'system', 'system', now(), now()),
  (md5('kotak-iaddon-map-PAYUD-comp')::uuid::text, '683ce302-7eae-404c-ae21-21059d07a283', NULL, '1a0f3c10-1a1a-4f01-9a11-001a2b3c1011', md5('kotak-ins-addon-PAYUD')::uuid::text, NULL, true, false, 'system', 'system', now(), now()),
  (md5('kotak-iaddon-map-PAYUD-bundle')::uuid::text, '683ce302-7eae-404c-ae21-21059d07a283', NULL, 'bc3b72e0-1362-4ae6-abda-0e8419738a45', md5('kotak-ins-addon-PAYUD')::uuid::text, NULL, true, false, 'system', 'system', now(), now()),
  (md5('kotak-iaddon-map-EVP-comp')::uuid::text, '683ce302-7eae-404c-ae21-21059d07a283', NULL, '1a0f3c10-1a1a-4f01-9a11-001a2b3c1011', md5('kotak-ins-addon-EVP')::uuid::text, NULL, true, false, 'system', 'system', now(), now()),
  (md5('kotak-iaddon-map-EVP-bundle')::uuid::text, '683ce302-7eae-404c-ae21-21059d07a283', NULL, 'bc3b72e0-1362-4ae6-abda-0e8419738a45', md5('kotak-ins-addon-EVP')::uuid::text, NULL, true, false, 'system', 'system', now(), now()),
  (md5('kotak-iaddon-map-CPP-comp')::uuid::text, '683ce302-7eae-404c-ae21-21059d07a283', NULL, '1a0f3c10-1a1a-4f01-9a11-001a2b3c1011', md5('kotak-ins-addon-CPP')::uuid::text, NULL, true, false, 'system', 'system', now(), now()),
  (md5('kotak-iaddon-map-CPP-bundle')::uuid::text, '683ce302-7eae-404c-ae21-21059d07a283', NULL, 'bc3b72e0-1362-4ae6-abda-0e8419738a45', md5('kotak-ins-addon-CPP')::uuid::text, NULL, true, false, 'system', 'system', now(), now()),
  (md5('kotak-iaddon-map-VDP-comp')::uuid::text, '683ce302-7eae-404c-ae21-21059d07a283', NULL, '1a0f3c10-1a1a-4f01-9a11-001a2b3c1011', md5('kotak-ins-addon-VDP')::uuid::text, NULL, true, false, 'system', 'system', now(), now()),
  (md5('kotak-iaddon-map-VDP-bundle')::uuid::text, '683ce302-7eae-404c-ae21-21059d07a283', NULL, 'bc3b72e0-1362-4ae6-abda-0e8419738a45', md5('kotak-ins-addon-VDP')::uuid::text, NULL, true, false, 'system', 'system', now(), now()),
  (md5('kotak-iaddon-map-ATC-comp')::uuid::text, '683ce302-7eae-404c-ae21-21059d07a283', NULL, '1a0f3c10-1a1a-4f01-9a11-001a2b3c1011', md5('kotak-ins-addon-ATC')::uuid::text, NULL, true, false, 'system', 'system', now(), now()),
  (md5('kotak-iaddon-map-ATC-bundle')::uuid::text, '683ce302-7eae-404c-ae21-21059d07a283', NULL, 'bc3b72e0-1362-4ae6-abda-0e8419738a45', md5('kotak-ins-addon-ATC')::uuid::text, NULL, true, false, 'system', 'system', now(), now()),
  (md5('kotak-iaddon-map-DCA-comp')::uuid::text, '683ce302-7eae-404c-ae21-21059d07a283', NULL, '1a0f3c10-1a1a-4f01-9a11-001a2b3c1011', md5('kotak-ins-addon-DCA')::uuid::text, NULL, true, false, 'system', 'system', now(), now()),
  (md5('kotak-iaddon-map-DCA-bundle')::uuid::text, '683ce302-7eae-404c-ae21-21059d07a283', NULL, 'bc3b72e0-1362-4ae6-abda-0e8419738a45', md5('kotak-ins-addon-DCA')::uuid::text, NULL, true, false, 'system', 'system', now(), now())
ON CONFLICT (id) DO UPDATE SET is_active = true, is_deleted = false, updated_at = now();
`,
  },
  {
    db: 'motor',
    name: '84 retire VDP (insurer side)',
    sql: `
UPDATE insurer_addon_map
SET is_active = false, is_deleted = true, updated_at = now()
WHERE i_addon_id = md5('kotak-ins-addon-VDP')::uuid::text;

UPDATE insurer_addon
SET is_active = false, is_deleted = true, updated_at = now()
WHERE id = md5('kotak-ins-addon-VDP')::uuid::text;
`,
  },
  {
    db: 'master',
    name: '85 retire VDP (master side)',
    sql: `
UPDATE general_product_addon_map
SET is_active = false, is_deleted = true, updated_at = now()
WHERE addon_id = md5('kotak-gen-addon-VDP')::uuid::text;

UPDATE general_addon
SET is_active = false, is_deleted = true, updated_at = now()
WHERE id = md5('kotak-gen-addon-VDP')::uuid::text;
`,
  },
  {
    db: 'api',
    name: '86 premium response: 19 add-ons',
    sql: `
UPDATE field_mappings
SET mapping_config = jsonb_build_object(
      'sourceType', 'COMPUTED_FIELD',
      'formula', 'buildAddonsArray',
      'addonFields', (
        SELECT jsonb_agg(jsonb_build_object(
                 'id', v.id,
                 'name', v.name,
                 'resolver', jsonb_build_object(
                   'sourceType', 'ARRAY_FILTER',
                   'arrayPath', 'plans.addOns',
                   'filters', jsonb_build_object('addOnCode', v.code),
                   'returnField', 'netPremium',
                   'transformFn', jsonb_build_object('type', 'currency_to_number', 'decimals', 0))))
        FROM (VALUES
          ('fbbb186b-60d5-4348-a744-1abb5af3e076', 'Zero Depreciation', 'DEP'),
          ('aeae1ec1-1351-4e5e-bc2c-b5b1dced5ee6', 'Tyre', 'TYR'),
          ('7db0a527-7e6a-4a05-87c6-b36383169ec7', 'Consumable Cover', 'CON'),
          ('14167dd3-748a-4473-89f7-437e91e05388', 'Loss of Personal Belongings', 'LOP'),
          ('7c2088a4-899a-4632-b0ce-7a4bab1ba1c9', 'RoadSide Assistance', 'RSA'),
          ('67ab28e6-97c5-42c2-912c-23eb7a349388', 'Engine Protector', 'EP'),
          ('9da02772-55cd-4ca9-8dd2-c0cb63db8b00', 'Key Replacement', 'KP'),
          ('d3c324cc-909a-40cc-b41c-c9b1d25c31f6', 'Return To Invoice', 'RTI'),
          ('22f96897-498d-b5aa-1003-f69aacccccfc', 'Clutch Protect', 'CPP'),
          ('6f0986d2-b36b-3c47-412f-8bca3c94cb9d', 'EMI Protect', 'EMP'),
          ('03a2ea29-9e15-0318-f4e4-94f7c85ee10f', 'Courtesy Car Reimbursement', 'CCR'),
          ('b98e7159-3389-bdbd-3cd5-438113891781', 'Emergency Hotel and Taxi Expenses', 'EMH'),
          ('e2fb0a50-654c-4aef-62c2-de86013e7f3f', 'Hospital Cash Benefit', 'HCB'),
          ('68c23ea2-ed80-2ee3-5f83-52d9f252815b', 'Additional Personal Accident cover for unnamed', 'APA'),
          ('e8eb599b-e491-b911-c6fc-980a69e4c7f4', 'Additional CPA', 'ACPA'),
          ('2bf93ea9-60dd-ebdc-7002-d243946c9ef8', 'Pay As You Drive', 'PAYUD'),
          ('8b5996ca-818f-e4c9-2154-03f7a523a20b', 'Electric Vehicle Protect', 'EVP'),
          ('c0bea10a-341a-4d5f-8cc0-c7da52947d4d', 'Additional Towing Charges', 'ATC'),
          ('01180ba3-01da-4c23-813b-d18112b49303', 'Daily Car Allowance', 'DCA')
        ) AS v(id, name, code)
      )
    ),
    is_active = true,
    is_deleted = false,
    updated_at = now()
WHERE id = '07667f28-11a0-57f8-89c3-3f41fd758c46';   -- Kotak premium "addons" mapping
`,
  },
  {
    db: 'api',
    name: '87 coverage request array mappings',
    sql: `
UPDATE field_mappings
SET is_active = false, is_deleted = true, updated_at = now()
WHERE i_registry_id = 'bf55a922-22dc-5b90-af92-1065751d059a'
  AND data_direction_id = '17af23e2-7c41-4cec-8457-5a4c3b991dbb'
  AND external_field_path = 'plan.coverages';

INSERT INTO field_mappings
  (id, field_id, i_registry_id, api_category_id, external_field_path, data_direction_id,
   transform_fn_id, is_external_only_field, mapping_config,
   is_array_mapping, array_depth, array_metadata, version, is_active, is_deleted,
   created_by, updated_by, created_at, updated_at)
VALUES
  (md5('kotak-cov-arr-code')::uuid::text, NULL,
   'bf55a922-22dc-5b90-af92-1065751d059a', 'd283fa5d-2809-498a-8f13-d92085ff8288',
   'plan.coverages[*].coverageCode', '17af23e2-7c41-4cec-8457-5a4c3b991dbb', NULL, false,
   $j\${"sourceType": "USER_INPUT", "sourcePath": "_sourceItem"}$j$::jsonb,
   true, 1,
   $j\${"iterationType": "FLAT", "genericArrayPath": "requestCoverageCodes", "externalArrayPath": "plan.coverages"}$j$::jsonb,
   '1.0', true, false, 'system', 'system', now(), now()),

  (md5('kotak-cov-arr-params')::uuid::text, NULL,
   'bf55a922-22dc-5b90-af92-1065751d059a', 'd283fa5d-2809-498a-8f13-d92085ff8288',
   'plan.coverages[*].params', '17af23e2-7c41-4cec-8457-5a4c3b991dbb', NULL, false,
   $j\${"sourceType": "CONDITIONAL_LOGIC", "conditions": [
     {"when": "EQUALS", "field": "_sourceItem", "equals": "CPA",  "then": [{"paramId": "Tenure", "paramValue": "1"}]},
     {"when": "EQUALS", "field": "_sourceItem", "equals": "EA_Y1", "then": [{"paramId": "Tenure", "paramValue": "1"}]},
     {"when": "EQUALS", "field": "_sourceItem", "equals": "IMT_29", "then": [{"paramId": "No of Persons", "paramValue": "1"}]},
     {"when": "DEFAULT", "then": []}]}$j$::jsonb,
   true, 1,
   $j\${"iterationType": "FLAT", "genericArrayPath": "requestCoverageCodes", "externalArrayPath": "plan.coverages"}$j$::jsonb,
   '1.0', true, false, 'system', 'system', now(), now()),

  (md5('kotak-cov-arr-limit')::uuid::text, NULL,
   'bf55a922-22dc-5b90-af92-1065751d059a', 'd283fa5d-2809-498a-8f13-d92085ff8288',
   'plan.coverages[*].risks[0].limit', '17af23e2-7c41-4cec-8457-5a4c3b991dbb', NULL, false,
   $j\${"sourceType": "CONDITIONAL_LOGIC", "conditions": [
     {"when": "EQUALS", "field": "_sourceItem", "equals": "CPA", "then": 1500000},
     {"when": "EQUALS", "field": "_sourceItem", "equals": "IMT_29", "then": 0},
     {"when": "EQUALS", "field": "_sourceItem", "equals": "EA_Y1",
      "then": {"sourceType": "ARRAY_FILTER", "arrayPath": "coverages", "filters": {"id": "5e4b7f34-3660-4d37-a94d-011c3a47b819"}, "returnField": "value", "transformFn": {"type": "currency_to_number", "decimals": 0}}},
     {"when": "EQUALS", "field": "_sourceItem", "equals": "NED_Y1",
      "then": {"sourceType": "ARRAY_FILTER", "arrayPath": "coverages", "filters": {"id": "248c8b71-9d4a-4bc8-9187-4c52d15e4994"}, "returnField": "value", "transformFn": {"type": "currency_to_number", "decimals": 0}}},
     {"when": "EQUALS", "field": "_sourceItem", "equals": "BiFuel_OD_Y1",
      "then": {"sourceType": "ARRAY_FILTER", "arrayPath": "coverages", "filters": {"id": "0dd736fb-2de2-46a5-8c23-9984b6ff56f6"}, "returnField": "value", "transformFn": {"type": "currency_to_number", "decimals": 0}}},
     {"when": "DEFAULT", "then": 0}]}$j$::jsonb,
   true, 1,
   $j\${"iterationType": "FLAT", "genericArrayPath": "requestCoverageCodes", "externalArrayPath": "plan.coverages"}$j$::jsonb,
   '1.0', true, false, 'system', 'system', now(), now())
ON CONFLICT (id) DO UPDATE SET
  mapping_config = EXCLUDED.mapping_config, array_metadata = EXCLUDED.array_metadata,
  is_active = true, is_deleted = false, updated_at = now();
`,
  },
  {
    db: 'api',
    name: '88 premium response: coverages',
    sql: `
UPDATE field_mappings
SET mapping_config = jsonb_build_object(
      'sourceType', 'COMPUTED_FIELD',
      'formula', 'buildAddonsArray',
      'addonFields', (
        SELECT jsonb_agg(
          CASE WHEN v.id IS NULL
            THEN jsonb_build_object(
                   'name', v.name,
                   'resolver', jsonb_build_object(
                     'sourceType', 'ARRAY_FILTER', 'arrayPath', 'plans.coverages',
                     'filters', jsonb_build_object('coverageCode', v.code),
                     'returnField', 'netPremium',
                     'transformFn', jsonb_build_object('type', 'currency_to_number', 'decimals', 0)))
            ELSE jsonb_build_object(
                   'id', v.id, 'name', v.name,
                   'resolver', jsonb_build_object(
                     'sourceType', 'ARRAY_FILTER', 'arrayPath', 'plans.coverages',
                     'filters', jsonb_build_object('coverageCode', v.code),
                     'returnField', 'netPremium',
                     'transformFn', jsonb_build_object('type', 'currency_to_number', 'decimals', 0)))
          END)
        FROM (VALUES
          (NULL,                                   'Owner-Driver PA Cover (CPA)', 'CPA'),
          ('248c8b71-9d4a-4bc8-9187-4c52d15e4994', 'Non Electrical Accessories',  'NED_Y1'),
          ('5e4b7f34-3660-4d37-a94d-011c3a47b819', 'Electrical Accessories',      'EA_Y1'),
          ('0dd736fb-2de2-46a5-8c23-9984b6ff56f6', 'CNG/LPG External Kit',        'BiFuel_OD_Y1')
        ) AS v(id, name, code)
      )
    ),
    is_active = true, is_deleted = false, updated_at = now()
WHERE id = 'fba67997-90a4-529f-8a85-3d1e4e55538e';   -- Kotak response "coverages"
`,
  },
  {
    db: 'api',
    name: '89 premium response: CNG kit OD + TP as two lines',
    sql: `
UPDATE field_mappings
SET mapping_config = jsonb_build_object(
      'sourceType', 'COMPUTED_FIELD',
      'formula', 'buildAddonsArray',
      'addonFields', (
        SELECT jsonb_agg(
          CASE WHEN v.id IS NULL
            THEN jsonb_build_object(
                   'name', v.name,
                   'resolver', jsonb_build_object(
                     'sourceType', 'ARRAY_FILTER', 'arrayPath', 'plans.coverages',
                     'filters', jsonb_build_object('coverageCode', v.code),
                     'returnField', 'netPremium',
                     'transformFn', jsonb_build_object('type', 'currency_to_number', 'decimals', 0)))
            ELSE jsonb_build_object(
                   'id', v.id, 'name', v.name,
                   'resolver', jsonb_build_object(
                     'sourceType', 'ARRAY_FILTER', 'arrayPath', 'plans.coverages',
                     'filters', jsonb_build_object('coverageCode', v.code),
                     'returnField', 'netPremium',
                     'transformFn', jsonb_build_object('type', 'currency_to_number', 'decimals', 0)))
          END ORDER BY v.ord)
        FROM (VALUES
          (1, NULL,                                   'Owner-Driver PA Cover (CPA)',        'CPA'),
          (2, '248c8b71-9d4a-4bc8-9187-4c52d15e4994', 'Non Electrical Accessories',         'NED_Y1'),
          (3, '5e4b7f34-3660-4d37-a94d-011c3a47b819', 'Electrical Accessories',             'EA_Y1'),
          (4, '0dd736fb-2de2-46a5-8c23-9984b6ff56f6', 'CNG/LPG Kit - Own Damage',           'BiFuel_OD_Y1'),
          (5, NULL,                                   'CNG/LPG Kit - Third Party',          'BiFuel_TP')
        ) AS v(ord, id, name, code)
      )
    ),
    is_active = true, is_deleted = false, updated_at = now()
WHERE id = 'fba67997-90a4-529f-8a85-3d1e4e55538e';   -- Kotak response "coverages"
`,
  },
  {
    db: 'api',
    name: '90 insurer error -> Status / ErrorMessage',
    sql: `
INSERT INTO field_mappings
  (id, field_id, i_registry_id, api_category_id, external_field_path, data_direction_id,
   transform_fn_id, is_external_only_field, mapping_config,
   is_array_mapping, array_depth, version, is_active, is_deleted,
   created_by, updated_by, created_at, updated_at)
VALUES
  (md5('kotak-resp-status')::uuid::text, NULL, 'bf55a922-22dc-5b90-af92-1065751d059a', 'd283fa5d-2809-498a-8f13-d92085ff8288',
   'Status', 'f964791f-e795-41f2-8ca9-2635bd2b1c80', NULL, false,
   '{"sourceType":"CONDITIONAL_LOGIC","conditions":[{"when":"EXISTS","field":"vErrorMessage","then":"Fail"},{"when":"EXISTS","field":"error","then":"Fail"},{"when":"EXISTS","field":"message","then":"Fail"},{"when":"NOT_EXISTS","field":"offerId","then":"Fail"},{"when":"DEFAULT","then":"Success"}]}'::jsonb,
   false, 0, '1.0', true, false, 'system', 'system', now(), now()),
  (md5('kotak-resp-errormessage')::uuid::text, NULL, 'bf55a922-22dc-5b90-af92-1065751d059a', 'd283fa5d-2809-498a-8f13-d92085ff8288',
   'ErrorMessage', 'f964791f-e795-41f2-8ca9-2635bd2b1c80', NULL, false,
   '{"sourceType":"CONDITIONAL_LOGIC","conditions":[{"when":"EXISTS","field":"vErrorMessage","then":{"sourceType":"USER_INPUT","sourcePath":"vErrorMessage"}},{"when":"EXISTS","field":"error","then":{"sourceType":"USER_INPUT","sourcePath":"error"}},{"when":"EXISTS","field":"message","then":{"sourceType":"USER_INPUT","sourcePath":"message"}},{"when":"NOT_EXISTS","field":"offerId","then":"Kotak could not return a quote for the selected options."},{"when":"DEFAULT","then":""}]}'::jsonb,
   false, 0, '1.0', true, false, 'system', 'system', now(), now())
ON CONFLICT (id) DO UPDATE SET
  mapping_config = EXCLUDED.mapping_config, is_active = true, is_deleted = false, updated_at = now();

-- in case the first versions were saved under different ids, keep only one active row per field
UPDATE field_mappings
SET is_active = false, is_deleted = true, updated_at = now()
WHERE i_registry_id     = 'bf55a922-22dc-5b90-af92-1065751d059a'
  AND data_direction_id = 'f964791f-e795-41f2-8ca9-2635bd2b1c80'
  AND external_field_path IN ('Status', 'ErrorMessage')
  AND id NOT IN (md5('kotak-resp-status')::uuid::text, md5('kotak-resp-errormessage')::uuid::text);
`,
  },

  // ======================= NEW: SAOD / OD-only (productCode 1067) + extra coverages =======================
  {
    db: 'api',
    name: '91 coverage params/limits: IMT_28, PDPA, UPPA',
    sql: `
UPDATE field_mappings
SET mapping_config = $j$
{"sourceType": "CONDITIONAL_LOGIC", "conditions": [
  {"when": "EQUALS", "field": "_sourceItem", "equals": "CPA",    "then": [{"paramId": "Tenure", "paramValue": "1"}]},
  {"when": "EQUALS", "field": "_sourceItem", "equals": "EA_Y1",  "then": [{"paramId": "Tenure", "paramValue": "1"}]},
  {"when": "EQUALS", "field": "_sourceItem", "equals": "IMT_29", "then": [{"paramId": "No of Persons", "paramValue": "1"}]},
  {"when": "EQUALS", "field": "_sourceItem", "equals": "IMT_28", "then": [{"paramId": "No of Persons", "paramValue": "1"}]},
  {"when": "EQUALS", "field": "_sourceItem", "equals": "PDPA",   "then": [{"paramId": "No of Persons", "paramValue": "1"}]},
  {"when": "EQUALS", "field": "_sourceItem", "equals": "UPPA",   "then": [{"paramId": "No of Persons", "paramValue": "5"}]},
  {"when": "DEFAULT", "then": []}]}$j$::jsonb,
    updated_at = now()
WHERE id = md5('kotak-cov-arr-params')::uuid::text;

UPDATE field_mappings
SET mapping_config = $j$
{"sourceType": "CONDITIONAL_LOGIC", "conditions": [
  {"when": "EQUALS", "field": "_sourceItem", "equals": "CPA", "then": 1500000},
  {"when": "EQUALS", "field": "_sourceItem", "equals": "IMT_29", "then": 0},
  {"when": "EQUALS", "field": "_sourceItem", "equals": "IMT_28", "then": 0},
  {"when": "EQUALS", "field": "_sourceItem", "equals": "EA_Y1",
   "then": {"sourceType": "ARRAY_FILTER", "arrayPath": "coverages", "filters": {"id": "5e4b7f34-3660-4d37-a94d-011c3a47b819"}, "returnField": "value", "transformFn": {"type": "currency_to_number", "decimals": 0}}},
  {"when": "EQUALS", "field": "_sourceItem", "equals": "NED_Y1",
   "then": {"sourceType": "ARRAY_FILTER", "arrayPath": "coverages", "filters": {"id": "248c8b71-9d4a-4bc8-9187-4c52d15e4994"}, "returnField": "value", "transformFn": {"type": "currency_to_number", "decimals": 0}}},
  {"when": "EQUALS", "field": "_sourceItem", "equals": "BiFuel_OD_Y1",
   "then": {"sourceType": "ARRAY_FILTER", "arrayPath": "coverages", "filters": {"id": "0dd736fb-2de2-46a5-8c23-9984b6ff56f6"}, "returnField": "value", "transformFn": {"type": "currency_to_number", "decimals": 0}}},
  {"when": "EQUALS", "field": "_sourceItem", "equals": "UPPA",
   "then": {"sourceType": "ARRAY_FILTER", "arrayPath": "coverages", "filters": {"id": "61986aea-99f9-4ce0-903c-38a11de0c108"}, "returnField": "value", "transformFn": {"type": "currency_to_number", "decimals": 0}}},
  {"when": "EQUALS", "field": "_sourceItem", "equals": "PDPA",
   "then": {"sourceType": "ARRAY_FILTER", "arrayPath": "coverages", "filters": {"id": "7028e1e0-60c3-46c2-8d7e-4f3b300b332d"}, "returnField": "value", "transformFn": {"type": "currency_to_number", "decimals": 0}}},
  {"when": "DEFAULT", "then": 0}]}$j$::jsonb,
    updated_at = now()
WHERE id = md5('kotak-cov-arr-limit')::uuid::text;
`,
  },
  {
    db: 'api',
    name: '92 premium response: coverages (9 lines, final order)',
    sql: `
UPDATE field_mappings
SET mapping_config = jsonb_build_object(
      'sourceType', 'COMPUTED_FIELD',
      'formula', 'buildAddonsArray',
      'addonFields', (
        SELECT jsonb_agg(
          CASE WHEN v.id IS NULL
            THEN jsonb_build_object(
                   'name', v.name,
                   'resolver', jsonb_build_object(
                     'sourceType', 'ARRAY_FILTER', 'arrayPath', 'plans.coverages',
                     'filters', jsonb_build_object('coverageCode', v.code),
                     'returnField', 'netPremium',
                     'transformFn', jsonb_build_object('type', 'currency_to_number', 'decimals', 0)))
            ELSE jsonb_build_object(
                   'id', v.id, 'name', v.name,
                   'resolver', jsonb_build_object(
                     'sourceType', 'ARRAY_FILTER', 'arrayPath', 'plans.coverages',
                     'filters', jsonb_build_object('coverageCode', v.code),
                     'returnField', 'netPremium',
                     'transformFn', jsonb_build_object('type', 'currency_to_number', 'decimals', 0)))
          END ORDER BY v.ord)
        FROM (VALUES
          (1, NULL,                                   'Owner-Driver PA Cover (CPA)',    'CPA'),
          (2, NULL,                                   'Legal Liability to Employee',    'IMT_29'),
          (3, '248c8b71-9d4a-4bc8-9187-4c52d15e4994', 'Non Electrical Accessories',     'NED_Y1'),
          (4, '5e4b7f34-3660-4d37-a94d-011c3a47b819', 'Electrical Accessories',         'EA_Y1'),
          (5, '0dd736fb-2de2-46a5-8c23-9984b6ff56f6', 'CNG/LPG Kit - Own Damage',       'BiFuel_OD_Y1'),
          (6, NULL,                                   'CNG/LPG Kit - Third Party',      'BiFuel_TP'),
          (7, '61986aea-99f9-4ce0-903c-38a11de0c108', 'Unnamed Passenger Cover',        'UPPA'),
          (8, '7028e1e0-60c3-46c2-8d7e-4f3b300b332d', 'PA for Paid Driver',             'PDPA'),
          (9, 'ca8ec081-1699-42c7-9f80-8840631f152e', 'Legal Liability to Paid Driver', 'IMT_28')
        ) AS v(ord, id, name, code)
      )
    ),
    is_active = true, is_deleted = false, updated_at = now()
WHERE id = 'fba67997-90a4-529f-8a85-3d1e4e55538e';   -- Kotak response "coverages"
`,
  },
  {
    db: 'motor',
    name: '93 KV policy type SAOD',
    sql: `
INSERT INTO insurer_key_value_store
  (id, g_insurer_id, category_id, base_kvs_id, code, key_name, parent_key_id,
   is_active, is_deleted, created_by, updated_by, created_at, updated_at)
SELECT md5('kotak-policytype-saod')::uuid::text,
       '6c9f2bdb-d891-48d1-ab63-3ae95acdcca9',
       'b5567bc5-850e-43c1-b550-b36f9cae421d',
       '550e8400-e29b-41d4-a716-446655440000',
       'OD Only', 'SAOD', NULL,
       true, false, 'system', 'system', now(), now()
WHERE EXISTS (SELECT 1 FROM insurer_key_value_category
              WHERE id = 'b5567bc5-850e-43c1-b550-b36f9cae421d')
ON CONFLICT (id) DO UPDATE SET
  code = EXCLUDED.code, key_name = EXCLUDED.key_name, base_kvs_id = EXCLUDED.base_kvs_id,
  is_active = true, is_deleted = false, updated_at = now();
`,
  },
  {
    db: 'motor',
    name: '94 insurer add-on map for SAOD policy type',
    sql: `
INSERT INTO insurer_addon_map
  (id, g_product_id, g_sub_product_id, g_policy_type_id, i_addon_id, i_plan_variant_id,
   is_active, is_deleted, created_by, updated_by, created_at, updated_at)
SELECT md5('kotak-iaddon-map-' || c || '-saod')::uuid::text,
       '683ce302-7eae-404c-ae21-21059d07a283', NULL,
       '550e8400-e29b-41d4-a716-446655440000',
       md5('kotak-ins-addon-' || c)::uuid::text, NULL,
       true, false, 'system', 'system', now(), now()
FROM unnest(ARRAY['EMP','CCR','EMH','HCB','PAYUD','EVP','CPP','ATC','DCA']) AS c
ON CONFLICT (id) DO UPDATE SET is_active = true, is_deleted = false, updated_at = now();
`,
  },
  {
    db: 'master',
    name: '95 general add-on map for SAOD policy type',
    sql: `
INSERT INTO general_product_addon_map
  (id, product_id, addon_id, policy_type_id, is_active, is_deleted, created_by, updated_by, created_at, updated_at)
SELECT md5('kotak-gen-addon-map-' || a.code || '-saod')::uuid::text,
       '683ce302-7eae-404c-ae21-21059d07a283', a.id,
       '550e8400-e29b-41d4-a716-446655440000',
       true, false, 'system', 'system', now(), now()
FROM (VALUES
  ('EMP',   md5('kotak-gen-addon-EMP')::uuid::text),
  ('CCR',   md5('kotak-gen-addon-CCR')::uuid::text),
  ('EMH',   md5('kotak-gen-addon-EMH')::uuid::text),
  ('HCB',   md5('kotak-gen-addon-HCB')::uuid::text),
  ('PAYUD', md5('kotak-gen-addon-PAYUD')::uuid::text),
  ('EVP',   md5('kotak-gen-addon-EVP')::uuid::text),
  ('CPP',   md5('kotak-gen-addon-CPP')::uuid::text),
  ('ATC',   'c0bea10a-341a-4d5f-8cc0-c7da52947d4d'),
  ('DCA',   '01180ba3-01da-4c23-813b-d18112b49303')
) AS a(code, id)
WHERE EXISTS (SELECT 1 FROM general_addon g WHERE g.id = a.id)
  AND NOT EXISTS (SELECT 1 FROM general_product_addon_map m
                  WHERE m.product_id = '683ce302-7eae-404c-ae21-21059d07a283'
                    AND m.addon_id = a.id
                    AND m.policy_type_id = '550e8400-e29b-41d4-a716-446655440000')
ON CONFLICT (id) DO UPDATE SET is_active = true, is_deleted = false, updated_at = now();
`,
  },
  {
    db: 'api',
    name: '96 productCode conditional (SAOD 1067 / SATP 1013 / Roll Over 1011)',
    sql: `
UPDATE field_mappings
SET mapping_config = $j$
{
  "sourceType": "CONDITIONAL_LOGIC",
  "conditions": [
    { "when": "EQUALS", "field": "policyTypeKeyName", "equals": "SAOD", "then": "1067" },
    { "when": "EQUALS", "field": "policyTypeKeyName", "equals": "SATP", "then": "1013" },
    { "when": "EQUALS", "field": "businessKeyName",   "equals": "Roll Over", "then": "1011" },
    { "when": "DEFAULT", "then": "1063" }
  ]
}$j$::jsonb,
    updated_at = now()
WHERE id = '9f2600ea-885d-5a3e-8f80-15bfd04721c6';
`,
  },
  {
    db: 'api',
    name: '97 prevPolicy.expiryDate conditional (SAOD -> odExpiryDate)',
    sql: `
UPDATE field_mappings
SET mapping_config = $j$
{
  "sourceType": "CONDITIONAL_LOGIC",
  "conditions": [
    { "when": "EQUALS", "field": "policyTypeKeyName", "equals": "SAOD",
      "then": { "sourceType": "USER_INPUT", "sourcePath": "odExpiryDate",
                "transformFn": { "type": "date_format", "format": "YYYY-MM-DD" } } },
    { "when": "EXISTS", "field": "tpExpiryDate",
      "then": { "sourceType": "USER_INPUT", "sourcePath": "tpExpiryDate",
                "transformFn": { "type": "date_format", "format": "YYYY-MM-DD" } } },
    { "when": "DEFAULT", "then": "" }
  ]
}$j$::jsonb,
    is_active = true, is_deleted = false, updated_at = now()
WHERE i_registry_id = 'bf55a922-22dc-5b90-af92-1065751d059a'
  AND data_direction_id = '17af23e2-7c41-4cec-8457-5a4c3b991dbb'
  AND external_field_path = 'product.prevPolicy.expiryDate';
`,
  },
  {
    db: 'api',
    name: '98 SAOD prevPolicy TP-policy mappings',
    sql: `
INSERT INTO field_mappings
  (id, field_id, i_registry_id, api_category_id, external_field_path, data_direction_id,
   transform_fn_id, is_external_only_field, mapping_config,
   is_array_mapping, array_depth, version, is_active, is_deleted,
   created_by, updated_by, created_at, updated_at)
VALUES
  (md5('kotak-od-prev-tp-expiry')::uuid::text, NULL,
   'bf55a922-22dc-5b90-af92-1065751d059a', 'd283fa5d-2809-498a-8f13-d92085ff8288',
   'product.prevPolicy.tpExpiryDate', '17af23e2-7c41-4cec-8457-5a4c3b991dbb', NULL, false,
   $j$
   { "sourceType": "CONDITIONAL_LOGIC",
     "conditions": [
       { "when": "EQUALS", "field": "policyTypeKeyName", "equals": "SAOD",
         "then": { "sourceType": "USER_INPUT", "sourcePath": "tpExpiryDate",
                   "transformFn": { "type": "date_format", "format": "YYYY-MM-DD" } } },
       { "when": "DEFAULT", "then": "" } ] }
   $j$::jsonb,
   false, 0, '1.0', true, false, 'system', 'system', now(), now()),

  (md5('kotak-od-prev-tp-policyno')::uuid::text, NULL,
   'bf55a922-22dc-5b90-af92-1065751d059a', 'd283fa5d-2809-498a-8f13-d92085ff8288',
   'product.prevPolicy.tpPolicyNumber', '17af23e2-7c41-4cec-8457-5a4c3b991dbb', NULL, false,
   $j$
   { "sourceType": "CONDITIONAL_LOGIC",
     "conditions": [
       { "when": "EXISTS", "field": "tpPolicyNumber",
         "then": { "sourceType": "USER_INPUT", "sourcePath": "tpPolicyNumber" } },
       { "when": "EQUALS", "field": "policyTypeKeyName", "equals": "SAOD",
         "then": { "sourceType": "USER_INPUT", "sourcePath": "prevPolicyNo" } },
       { "when": "DEFAULT", "then": "" } ] }
   $j$::jsonb,
   false, 0, '1.0', true, false, 'system', 'system', now(), now()),

  (md5('kotak-od-prev-tp-start')::uuid::text, NULL,
   'bf55a922-22dc-5b90-af92-1065751d059a', 'd283fa5d-2809-498a-8f13-d92085ff8288',
   'product.prevPolicy.tpStartDate', '17af23e2-7c41-4cec-8457-5a4c3b991dbb', NULL, false,
   $j$
   { "sourceType": "CONDITIONAL_LOGIC",
     "conditions": [
       { "when": "EXISTS", "field": "tpStartDate",
         "then": { "sourceType": "USER_INPUT", "sourcePath": "tpStartDate",
                   "transformFn": { "type": "date_format", "format": "YYYY-MM-DD" } } },
       { "when": "EQUALS", "field": "policyTypeKeyName", "equals": "SAOD",
         "then": { "sourceType": "USER_INPUT", "sourcePath": "registrationDate",
                   "transformFn": { "type": "date_format", "format": "YYYY-MM-DD" } } },
       { "when": "DEFAULT", "then": "" } ] }
   $j$::jsonb,
   false, 0, '1.0', true, false, 'system', 'system', now(), now()),

  (md5('kotak-od-prev-tp-insurer')::uuid::text, NULL,
   'bf55a922-22dc-5b90-af92-1065751d059a', 'd283fa5d-2809-498a-8f13-d92085ff8288',
   'product.prevPolicy.tpinsurerName', '17af23e2-7c41-4cec-8457-5a4c3b991dbb', NULL, false,
   $j$
   { "sourceType": "CONDITIONAL_LOGIC",
     "conditions": [
       { "when": "EXISTS", "field": "tpInsurerId",
         "then": { "sourceType": "MASTER_TABLE_LOOKUP",
                   "resolver": { "type": "GRPC", "method": "GetInsurerPreviousInsurerByInsurerIds",
                                 "params": ["tpInsurerId", "gInsurerId"], "service": "motor_insurer",
                                 "payloadKeys": {"gInsurerId": "gInsurerId", "tpInsurerId": "gPrevInsId"},
                                 "responseKey": "code"} } },
       { "when": "EQUALS", "field": "policyTypeKeyName", "equals": "SAOD",
         "then": { "sourceType": "MASTER_TABLE_LOOKUP",
                   "resolver": { "type": "GRPC", "method": "GetInsurerPreviousInsurerByInsurerIds",
                                 "params": ["prevInsurerId", "gInsurerId"], "service": "motor_insurer",
                                 "payloadKeys": {"gInsurerId": "gInsurerId", "prevInsurerId": "gPrevInsId"},
                                 "responseKey": "code"} } },
       { "when": "DEFAULT", "then": "" } ] }
   $j$::jsonb,
   false, 0, '1.0', true, false, 'system', 'system', now(), now())
ON CONFLICT (id) DO UPDATE SET
  external_field_path = EXCLUDED.external_field_path,
  mapping_config      = EXCLUDED.mapping_config,
  is_active = true, is_deleted = false, updated_at = now();
`,
  },
  {
    db: 'api',
    name: '99 plan.coverages conditional (SAOD -> none) [config only]',
    // NOTE: your raw SQL also set is_active = true / is_deleted = false on this row. Step 87 retires the
    // single 'plan.coverages' row in favour of the plan.coverages[*] array mappings, so re-activating it
    // here would run both styles at once. This step therefore updates mapping_config only.
    sql: `
UPDATE field_mappings
SET mapping_config = '{
      "sourceType": "CONDITIONAL_LOGIC",
      "conditions": [
        { "when": "EQUALS", "field": "policyTypeKeyName", "equals": "SAOD", "then": [] },
        { "when": "EQUALS", "field": "customerType", "equals": "Corporate",
          "then": [ { "coverageCode": "IMT_29",
                      "params": [ { "paramId": "No of Persons", "paramValue": "1" } ],
                      "risks":  [ { "limit": 0 } ] } ] },
        { "when": "EQUALS", "field": "CPACover", "equals": false, "then": [] },
        { "when": "DEFAULT",
          "then": [ { "coverageCode": "CPA",
                      "params": [ { "paramId": "Tenure", "paramValue": "1" } ],
                      "risks":  [ { "limit": 1500000 } ] } ] }
      ]
    }'::jsonb,
    updated_at = now()
WHERE i_registry_id      = 'bf55a922-22dc-5b90-af92-1065751d059a'
  AND data_direction_id  = '17af23e2-7c41-4cec-8457-5a4c3b991dbb'
  AND external_field_path = 'plan.coverages';
`,
  },
  {
    db: 'api',
    name: '100 env notes (product codes)',
    sql: `
UPDATE insurer_product_registry_env
SET notes = 'Kotak productCode 1063 / 1011 / 1013 / 1067 (OD Only)', updated_at = now()
WHERE id = '098daee2-d649-5cce-9d98-9b928518410a'
   OR id = '098daee2-d689-5cce-9d98-9b928518410a';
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
    ["field_mappings (Kotak, active) by direction  [request dir 17af23e2.., response dir f964791f..]",
     `SELECT data_direction_id, count(*) AS rows FROM field_mappings
      WHERE i_registry_id = 'bf55a922-22dc-5b90-af92-1065751d059a' AND is_active AND NOT is_deleted
      GROUP BY data_direction_id ORDER BY 1`],
    ["premium response mappings (expect addons = 19 add-on fields)",
     `SELECT jsonb_array_length(mapping_config->'addonFields') AS addon_fields
      FROM field_mappings WHERE id = '07667f28-11a0-57f8-89c3-3f41fd758c46'`],
    ["premium response coverages (expect 9 coverage fields)",
     `SELECT jsonb_array_length(mapping_config->'addonFields') AS coverage_fields
      FROM field_mappings WHERE id = 'fba67997-90a4-529f-8a85-3d1e4e55538e'`],
    ["productCode mapping (expect 1067 / 1013 / 1011 / 1063 conditions)",
     `SELECT jsonb_array_length(mapping_config->'conditions') AS conditions
      FROM field_mappings WHERE id = '9f2600ea-885d-5a3e-8f80-15bfd04721c6'`],
    ["api_operations (Kotak)",
     `SELECT id, operation_code, is_active FROM api_operations WHERE id = '38a41e48-a489-5a79-bfa5-e729570f4e1b'`],
  ],
  orch: [
    ["workflow wiring (expect 1 row)",
     `SELECT s.step_code, b.binding_id, c.i_registry_id FROM workflow_steps s
      JOIN workflow_bindings b ON b.workflow_step_id = s.id
      JOIN insurer_workflow_config c ON c.workflow_step_id = s.id
      WHERE s.id = '480d64a7-bb2d-5b02-999f-8feda2761800'`],
  ],
  master: [
    ["new Kotak general add-ons (expect 9 active, VDP retired)",
     `SELECT count(*) AS active_addons FROM general_addon WHERE id IN (
        md5('kotak-gen-addon-EMP')::uuid::text, md5('kotak-gen-addon-CCR')::uuid::text, md5('kotak-gen-addon-EMH')::uuid::text,
        md5('kotak-gen-addon-HCB')::uuid::text, md5('kotak-gen-addon-APA')::uuid::text, md5('kotak-gen-addon-ACPA')::uuid::text,
        md5('kotak-gen-addon-PAYUD')::uuid::text, md5('kotak-gen-addon-EVP')::uuid::text, md5('kotak-gen-addon-CPP')::uuid::text)
        AND is_active AND NOT is_deleted`],
    ["SAOD add-on map rows (expect up to 9)",
     `SELECT count(*) AS saod_addon_maps FROM general_product_addon_map
      WHERE policy_type_id = '550e8400-e29b-41d4-a716-446655440000' AND is_active AND NOT is_deleted
        AND id IN (SELECT md5('kotak-gen-addon-map-' || c || '-saod')::uuid::text
                   FROM unnest(ARRAY['EMP','CCR','EMH','HCB','PAYUD','EVP','CPP','ATC','DCA']) AS c)`],
  ],
  motor: [
    ["Kotak insurer coverages / add-ons (expect 7 / 11 active)",
     `SELECT (SELECT count(*) FROM insurer_coverage WHERE g_insurer_id = '6c9f2bdb-d891-48d1-ab63-3ae95acdcca9' AND is_active AND NOT is_deleted
               AND code IN ('UPPA','PDPA','IMT_28','IMT_29','NED_Y1','EA_Y1','BiFuel_OD_Y1')) AS coverages,
             (SELECT count(*) FROM insurer_addon WHERE g_insurer_id = '6c9f2bdb-d891-48d1-ab63-3ae95acdcca9' AND is_active AND NOT is_deleted
               AND code IN ('EMP','CCR','EMH','HCB','APA','ACPA','PAYUD','EVP','CPP','ATC','DCA')) AS addons`],
    ["Kotak policy-type KVs (expect SATP + SAOD)",
     `SELECT key_name, code FROM insurer_key_value_store
      WHERE g_insurer_id = '6c9f2bdb-d891-48d1-ab63-3ae95acdcca9'
        AND key_name IN ('SATP','SAOD') AND is_active AND NOT is_deleted`],
    ["RTO MH01 -> Kotak code (expect 21170)",
     `SELECT code, rto_code, i_city_id FROM insurer_rto WHERE id = 'ff0b88b2-d218-5328-8e95-d099250c198e'`],
  ],
};

async function main() {
  let Client;
  if (!DRY) {
    try { ({ Client } = require("pg")); }
    catch (_) { console.error("Missing dependency 'pg'. Run:  pnpm add -D -w pg"); process.exit(1); }
  }

  const steps = STEPS.filter((s) => !ONLY || s.db === ONLY);
  console.log(`Kotak seed: ${steps.length} steps${DRY ? " (dry run)" : ""}\n`);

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