import { forwardRef, Inject, Injectable, Logger } from "@nestjs/common";
import { TransformService } from "../transform-module/transform.service";
import { ResponseFactory } from "@app/shared";

export interface TransformationConfig {
  insurerRegistryId: string;
  apiCategoryId: string;
  dataDirection: "request" | "response";
  requestSchemaId?: string;
  responseSchemaId?: string;
  workflowInstanceId?: string;
  gSubProductId?: string;
  gProductId?: string;
  variantId?: string;
  persistFields?: string[];
  stepInputData?: Record<string, any>;
  operationCode?: string;
  stepCode?: string;
}
interface ValidationError {
  code: string;
  message: string;
}
@Injectable()
export class FieldMappingService {
  private readonly logger = new Logger(FieldMappingService.name);

  constructor(
    @Inject(forwardRef(() => TransformService))
    private readonly transformService: TransformService
  ) { }

  async transformRequest(
    workFlowInPut: Record<string, any>,
    insurerRegistryId: string,
    apiCategoryId: string,
    requestSchemaId: string,
    workflowInstanceId: string,
    gSubProductId?: string,
    gProductId?: string,
    variantId?: string,
    // WHY: Propagate active operationCode and stepCode so field mapping transformations
    // can conditionally evaluate rules based on which workflow step or API operation is currently executing
    operationCode?: string,
    stepCode?: string,
  ): Promise<Record<string, any>> {

    this.logger.error("Transform input debug", {
      data: workFlowInPut,
      insurerRegistryId,
      apiCategoryId,
      requestSchemaId,
      workflowInstanceId,
      gSubProductId,
      gProductId,
      variantId,
      operationCode,
      stepCode,
    });

    // Validate inputs
    this.validateTransformInputs(
      workFlowInPut,
      insurerRegistryId,
      apiCategoryId,
      "request",
      workflowInstanceId
    );
    // console.log('gSubProductIdgSubProductIdgSubProductId', gSubProductId);

    return this.transform(workFlowInPut, {
      insurerRegistryId,
      apiCategoryId,
      requestSchemaId,
      dataDirection: "request",
      workflowInstanceId,
      gSubProductId,
      gProductId,
      variantId,
      operationCode,
      stepCode,
    });
  }

  async transformResponse(
    externalData: Record<string, any>,
    insurerRegistryId: string,
    apiCategoryId: string,
    responseSchemaId: string,
    workflowInstanceId: string,
    gSubProductId?: string,
    gProductId?: string,
    variantId?: string,
    persistFields: string[] = [],
    stepInputData?: Record<string, any>,
  ): Promise<Record<string, any>> {
    // Validate inputs
    this.validateTransformInputs(
      externalData,
      insurerRegistryId,
      apiCategoryId,
      "response",
      workflowInstanceId
    );

    return this.transform(externalData, {
      insurerRegistryId,
      apiCategoryId,
      responseSchemaId,
      dataDirection: "response",
      workflowInstanceId,
      gSubProductId,
      gProductId,
      variantId,
      persistFields,
      stepInputData,
    });
  }

  private validateTransformInputs(
    data: Record<string, any>,
    insurerRegistryId: string,
    apiCategoryId: string,
    direction: string,
    workflowInstanceId: string
  ): void {
    const errors: ValidationError[] = [];

    if (!data || typeof data !== "object") {
      errors.push({
        code: "INVALID_DATA",
        message: `${direction} data must be a valid object`,
      });
    }

    if (!insurerRegistryId || typeof insurerRegistryId !== "string") {
      errors.push({
        code: "INVALID_INSURER_REGISTRY_ID",
        message: "Insurer registry ID is required and must be a string",
      });
    }

    if (!apiCategoryId || typeof apiCategoryId !== "string") {
      errors.push({
        code: "INVALID_API_CATEGORY_ID",
        message: "API category ID is required and must be a string",
      });
    }

    if (errors.length > 0) {
      ResponseFactory.validationError(
        errors,
        `Invalid ${direction} transformation parameters`
      );
    }
  }

  private async transform(
    data: Record<string, any>,
    config: TransformationConfig
  ): Promise<Record<string, any>> {

    try {
      this.logger.debug(`Starting ${config.dataDirection} transformation`, {
        iRegistryId: config.insurerRegistryId,
        apiCategoryId: config.apiCategoryId,
        dataDirection: config.dataDirection,
        schemaId:
          config.dataDirection === "request"
            ? config.requestSchemaId
            : config.responseSchemaId,
        inputDataKeys: Object.keys(data),
        workflowInstanceId: config.workflowInstanceId,
      });
      // console.log('configconfigconfig', config);

      const mappings = {
        iRegistryId: config.insurerRegistryId,
        apiCategoryId: config.apiCategoryId,
        dataDirection: config.dataDirection,
        requestSchemaId: config.requestSchemaId,
        responseSchemaId: config.responseSchemaId,
        workflowInstanceId: config.workflowInstanceId,
        gProductId: config.gProductId,
        gSubProductId: config.gSubProductId,
        variantId: config.variantId,
        persistFields: config.persistFields ?? [],
        stepInputData: config.stepInputData,
        operationCode: config.operationCode,
        stepCode: config.stepCode,
      };

      const output = await this.transformService.transformData(data, mappings);

      // Validate output
      if (!output || typeof output !== "object") {
        throw new Error("Transform service returned invalid output");
      }

      // If the transform service returned a SafeError, throw it so the step is marked as failed
      if ("stage" in output && "message" in output) {
        throw new Error(String((output as any).message));
      }

      this.logger.debug(`${config.dataDirection} transformation completed`, {
        inputKeys: Object.keys(data),
        outputKeys: Object.keys(output),
        recordCount: Array.isArray(output) ? output.length : 1,
      });

      return output;
    } catch (error) {
      const validationErrors = error.error?.errors || error.errors || [];

      this.logger.error(`Failed to transform ${config.dataDirection} data`, {
        insurerRegistryId: config.insurerRegistryId,
        apiCategoryId: config.apiCategoryId,
        dataDirection: config.dataDirection,
        error: error.message,
        validationErrors: validationErrors,
        errorDetails: JSON.stringify(validationErrors, null, 2),
        stack: error.stack,
      });

      if (validationErrors.length > 0) {
        // Re-throw with validation errors attached
        const enhancedError: any = new Error(
          `Failed to transform ${config.dataDirection} data: ${error.message}`
        );
        enhancedError.name = error.name;
        enhancedError.validationErrors = validationErrors;
        enhancedError.error = error.error;
        throw enhancedError;
      }


      ResponseFactory.internalError(
        `Failed to transform ${config.dataDirection} data: ${error.message}`
      );
    }
  }
}
