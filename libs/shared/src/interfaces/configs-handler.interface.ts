export interface ForeignKeyConfig {
  table: string;  
  field: string;  
}

export interface EntityConfig {
  table: string;
  requiredFields: string[];
  foreignKeys?: Record<string, ForeignKeyConfig>;
  uniqueFields?: string[];
}
export interface BulkUploadConfig {
  [entity: string]: EntityConfig & { handler?: string };
}