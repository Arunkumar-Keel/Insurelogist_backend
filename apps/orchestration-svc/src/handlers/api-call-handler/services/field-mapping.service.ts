import { Injectable, Logger } from "@nestjs/common";
import { DataTransformerServices } from "./data-transformer.service";
import { DynamicGrpcValidationService } from "../../../../../../libs/grpc/dynamic-grpc-validation.service";
import { TransformationConfig } from "../interfaces/data-transformer.interface";

@Injectable()
export class FieldMappingService {
  private readonly logger = new Logger(FieldMappingService.name);

  constructor(
    private readonly dataTransformer: DataTransformerServices,
    private readonly grpcValidation: DynamicGrpcValidationService
  ) {}

  /**
   * Load field mappings from API Engine Service via gRPC
   */
  // async loadFieldMappings(
  //   insurerRegistryId: string,
  //   apiCategoryId: string,
  //   dataDirection: 'request' | 'response'
  // ): Promise<any[]> {
  //   try {
  //     this.logger.debug(`Loading field mappings for ${dataDirection}`, {
  //       insurerRegistryId,
  //       apiCategoryId,
  //       dataDirection
  //     });

  //     const result = await this.grpcValidation.execute<any>(
  //       'api_engine',
  //       'GetFieldMappingsForConfig',
  //       {
  //         insurerRegistryId,
  //         apiCategoryId,
  //         dataDirection,
  //       }
  //     );

  //     const mappings = result.fieldMappings || [];
      
  //     this.logger.debug(`Loaded ${mappings.length} field mappings`);
      
  //     return mappings;
  //   } catch (error) {
  //     this.logger.error(`Failed to load field mappings`, {
  //       insurerRegistryId,
  //       apiCategoryId,
  //       dataDirection,
  //       error: error.message,
  //       stack: error.stack
  //     });
  //     throw new Error(`Failed to load field mappings: ${error.message}`);
  //   }
  // }

  /**
   * Transform request data: Internal → External
   * Delegates to DataTransformerService (implemented by colleague)
   */
  async transformRequest(
    inputData: Record<string, any>,
    insurerRegistryId: string,
    apiCategoryId: string,
    mappings: any[]
  ): Promise<Record<string, any>> {
    try {
      this.logger.debug(`Delegating request transformation to DataTransformerService`, {
        insurerRegistryId,
        apiCategoryId,
        fieldCount: mappings.length
      });

      const transformationConfig: TransformationConfig = {
        // fieldMappings: mappings,
        insurerRegistryId,
        apiCategoryId,
        dataDirection: 'request'
      };

      // Delegate to colleague's transformation service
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