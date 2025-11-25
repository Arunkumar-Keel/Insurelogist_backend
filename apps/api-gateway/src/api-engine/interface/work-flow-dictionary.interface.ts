export interface WorkflowDictionary {
  id: string;
  code: string;
  name: string;
  g_product_id: string;
  i_registry_id: string;
  workflow_category_id?: string;
  description?: string;
  version: string;
  effective_from?: string;
  effective_to?: string;
  is_active: boolean;
  is_deleted: boolean;
  created_by?: string;
  updated_by?: string;
  deleted_by?: string;
  created_at: string;
  updated_at: string;
  deleted_at?: string;
}