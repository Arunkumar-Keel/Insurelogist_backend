
/**
 * Payload for a field mapping used in transformation
 */
export interface MappingPayload {
  fieldId?: string;             // Optional: Field dictionary ID
  iRegistryId?: string;         // Optional: Insurer registry ID
  apiCategoryId?: string;       // Optional: API category ID
  dataDirectionId?: string;     // Optional: Data direction ID
  externalFieldPath: string;    // Path in external payload (single field)
  transformFnId?: string;       // Optional: Transform function ID
  mappingConfig: Record<string, any>; // JSON object, can contain transform config or default value
  version?: string;             // Optional version of mapping
  isActive?: boolean;           // Optional active flag
}
