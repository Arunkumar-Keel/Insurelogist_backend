/* -----------------------------------------
   Address - Partial Unique Index
----------------------------------------- */
DROP INDEX IF EXISTS address_unique;
CREATE UNIQUE INDEX address_unique
ON address (
  address_line1,
  COALESCE(address_line2, ''),
  COALESCE(landmark, ''),
  pincode_id,
  city_id,
  COALESCE(address_type_id, '')
)
WHERE is_deleted = false;

/* -----------------------------------------
   AddressMapping
----------------------------------------- */
DROP INDEX IF EXISTS address_mapping_unique;
CREATE UNIQUE INDEX address_mapping_unique
ON address_mapping (entity_id, entity_type_id, address_id)
WHERE is_deleted = false;

/* -----------------------------------------
   Contacts
----------------------------------------- */
DROP INDEX IF EXISTS contacts_value_unique;
CREATE UNIQUE INDEX contacts_value_unique
ON contacts (entity_type_id, entity_id, contact_type, value)
WHERE is_deleted = false;

DROP INDEX IF EXISTS contacts_primary_unique;
CREATE UNIQUE INDEX contacts_primary_unique
ON contacts (entity_type_id, entity_id, contact_type, "primary")
WHERE is_deleted = false;

/* -----------------------------------------
   CategoryRelation
----------------------------------------- */
DROP INDEX IF EXISTS category_relation_unique;
CREATE UNIQUE INDEX category_relation_unique
ON category_relation (child_category_id, parent_category_id)
WHERE is_deleted = false;

/* -----------------------------------------
   EntityType
----------------------------------------- */
DROP INDEX IF EXISTS entity_type_name_unique;
CREATE UNIQUE INDEX entity_type_name_unique
ON entity_type (name, code)
WHERE is_deleted = false;

/* -----------------------------------------
   KeyValueCategory
----------------------------------------- */
DROP INDEX IF EXISTS key_value_category_unique;
CREATE UNIQUE INDEX key_value_category_unique
ON key_value_category (category_name, code)
WHERE is_deleted = false;

/* -----------------------------------------
   KeyValueStore
----------------------------------------- */
DROP INDEX IF EXISTS key_value_store_unique;
CREATE UNIQUE INDEX key_value_store_unique
ON key_value_store (category_id, key_name, parent_key_id)
WHERE is_deleted = false;

