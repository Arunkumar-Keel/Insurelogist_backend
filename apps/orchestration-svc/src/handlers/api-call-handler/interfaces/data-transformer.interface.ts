export interface IDataTransformerService {
  /**
   * Transform data from internal format to external API format
   * @param internalData - Data in internal format
   * @param mappingConfig - Transformation configuration from field mappings
   * @returns Transformed data in external format
   */
  transformToExternal(
    internalData: Record<string, any>,
    mappingConfig: TransformationConfig
  ): Promise<Record<string, any>>;

  /**
   * Transform data from external API format to internal format
   * @param externalData - Data from external API
   * @param mappingConfig - Transformation configuration from field mappings
   * @returns Transformed data in internal format
   */
  transformToInternal(
    externalData: Record<string, any>,
    mappingConfig: TransformationConfig
  ): Promise<Record<string, any>>;
}

export interface TransformationConfig {
  // fieldMappings: any[];
  insurerRegistryId: string;
  apiCategoryId: string;
  dataDirection: 'request' | 'response';
}
