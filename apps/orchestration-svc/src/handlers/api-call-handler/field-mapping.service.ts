import { Injectable, Logger } from "@nestjs/common";
import { DataTransformationSvc } from "./data-transformer.service";
import { TransformationConfig } from "./interfaces/data-transformer.interface";
import { DynamicGrpcValidationService } from "@app/shared/grpc/dynamic-grpc-validation.service";

@Injectable()
export class FieldMappingService {
  private readonly logger = new Logger(FieldMappingService.name);

  constructor(
    private readonly dataTransformer: DataTransformationSvc,
    private readonly grpcValidation: DynamicGrpcValidationService
  ) {}

  async transformRequest(
    inputData: Record<string, any>,
    insurerRegistryId: string,
    apiCategoryId: string,
    // mappings: any[]
  ): Promise<Record<string, any>> {
    try {
      this.logger.debug(`Delegating request transformation to DataTransformerService`, {
        insurerRegistryId,
        apiCategoryId,
      });

      const transformationConfig: TransformationConfig = {
        insurerRegistryId,
        apiCategoryId,
        dataDirection: 'request'
      };

      const transformed = await this.dataTransformer.transformToExternal(
        inputData,
        transformationConfig
      );

      this.logger.debug(`Request transformation completed`);

      return transformed;
    } catch (error) {
      this.logger.error(`Failed to transform request`, {
        insurerRegistryId,
        apiCategoryId,
        error: error.message,
        stack: error.stack
      });
      throw new Error(`Failed to transform request: ${error.message}`);
    }
  }

  /**
   * Transform response data: External → Internal
   * Delegates to DataTransformerService (implemented by colleague)
   */
  async transformResponse(
    externalData: Record<string, any>,
    insurerRegistryId: string,
    apiCategoryId: string,
    // mappings: any[]
  ): Promise<Record<string, any>> {
    try {
      this.logger.debug(`Delegating response transformation to DataTransformerService`, {
        insurerRegistryId,
        apiCategoryId,
      });

      const transformationConfig: TransformationConfig = {
        insurerRegistryId,
        apiCategoryId,
        dataDirection: 'response'
      };

      // Delegate to colleague's transformation service
      const transformed = await this.dataTransformer.transformToInternal(
        externalData,
        transformationConfig
      );

      this.logger.debug(`Response transformation completed`);

      return transformed;
    } catch (error) {
      this.logger.error(`Failed to transform response`, {
        insurerRegistryId,
        apiCategoryId,
        error: error.message,
        stack: error.stack
      });
      throw new Error(`Failed to transform response: ${error.message}`);
    }
  }
}