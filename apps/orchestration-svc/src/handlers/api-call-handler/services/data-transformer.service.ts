import { Injectable, Logger } from "@nestjs/common";
import {
  IDataTransformerService,
  TransformationConfig,
} from "../interfaces/data-transformer.interface";
import { TransformService } from "../../transform.handler";

@Injectable()
export class DataTransformerServices implements IDataTransformerService {
  private readonly logger = new Logger(DataTransformerServices.name);
  constructor(private readonly tranformSvc: TransformService,
  ) {}
  /**
   * Transform internal data to external API format
   * TODO: Your colleague will implement the actual transformation logic
   */
  async transformToExternal(
    internalData: Record<string, any>,
    mappingConfig: TransformationConfig
  ): Promise<Record<string, any>> {
    this.logger.debug(`Transforming to external format`, {
      insurerRegistryId: mappingConfig.insurerRegistryId,
      apiCategoryId: mappingConfig.apiCategoryId,
    });
    const mappings ={
        insurerRegistryId :  mappingConfig.insurerRegistryId,
        apiCategoryId : mappingConfig.apiCategoryId,
       dataDirection: 'request'
      }

      // Transform data (reverse mapping: external -> internal)
      const output = await this.tranformSvc.transformData(internalData, mappings);

      this.logger.debug(`Internal transformation completed`, {
        outputKeys: Object.keys(output)
      });

      return output;
  }

  /**
   * Transform external API data to internal format
   * TODO: Your colleague will implement the actual transformation logic
   */
  async transformToInternal(
    externalData: Record<string, any>,
    mappingConfig: TransformationConfig
  ): Promise<Record<string, any>> {
    try {
      this.logger.debug(`Transforming to internal format`, {
        insurerRegistryId: mappingConfig.insurerRegistryId,
        apiCategoryId: mappingConfig.apiCategoryId,
      });
      const mappings ={
        insurerRegistryId :  mappingConfig.insurerRegistryId,
        apiCategoryId : mappingConfig.apiCategoryId,
       dataDirection: 'response'
      }

      // Transform data (reverse mapping: external -> internal)
      const output = await this.tranformSvc.transformData(externalData, mappings);

      this.logger.debug(`Internal transformation completed`, {
        outputKeys: Object.keys(output)
      });

      return output;

    } catch (error) {
      this.logger.error(`Failed to transform to internal format`, {
        insurerRegistryId: mappingConfig.insurerRegistryId,
        apiCategoryId: mappingConfig.apiCategoryId,
        error: error.message,
        stack: error.stack
      });
      throw new Error(`Failed to transform to internal format: ${error.message}`);
    }
  }
}
