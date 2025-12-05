import { Injectable, Logger } from "@nestjs/common";
import {
  IDataTransformerService,
  TransformationConfig,
} from "../interfaces/data-transformer.interface";
import { TransformService } from "../../transform.handler";

@Injectable()
export class DataTransformerServices implements IDataTransformerService {
  private readonly logger = new Logger(DataTransformerServices.name);
  constructor(private readonly tranformSvc: TransformService) {}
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
      fieldCount: mappingConfig.fieldMappings.length,
    });
    // const convert = this.tranformSvc.transformSingle(
    //   mappingConfig,
    //   internalData
    // );
    return internalData;
  }

  /**
   * Transform external API data to internal format
   * TODO: Your colleague will implement the actual transformation logic
   */
  async transformToInternal(
    externalData: Record<string, any>,
    mappingConfig: TransformationConfig
  ): Promise<Record<string, any>> {
    this.logger.debug(`Transforming to internal format`, {
      insurerRegistryId: mappingConfig.insurerRegistryId,
      apiCategoryId: mappingConfig.apiCategoryId,
      fieldCount: mappingConfig.fieldMappings.length,
    });

    // TODO: Implement transformation logic
    // For now, returning a placeholder
    // Your colleague will replace this with actual transformation

    return externalData; // Placeholder
  }
}
