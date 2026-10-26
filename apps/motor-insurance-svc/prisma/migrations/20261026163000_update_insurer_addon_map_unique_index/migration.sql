-- AlterTable: Add config column to insurer_addon_map for variant-specific limits/overrides
ALTER TABLE "insurer_addon_map" ADD COLUMN IF NOT EXISTS "config" JSONB;

-- Drop old unique indexes
DROP INDEX IF EXISTS insurer_addon_map_unique;
DROP INDEX IF EXISTS insurer_addon_map_gproductid_gpolicytypeid_iaddonid_isdeleted_key;

-- Recreate unique index including plan variant and sub-product
CREATE UNIQUE INDEX insurer_addon_map_unique
ON insurer_addon_map (
  g_product_id,
  g_policy_type_id,
  i_addon_id,
  COALESCE(g_sub_product_id, ''),
  COALESCE(i_plan_variant_id, '')
)
WHERE is_deleted = false;
