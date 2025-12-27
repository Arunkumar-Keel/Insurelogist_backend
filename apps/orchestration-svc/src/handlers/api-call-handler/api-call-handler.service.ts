import { Injectable, Logger } from "@nestjs/common";
import { PrismaService } from "../../prisma/prisma.service";
import { RepositoryService } from "@app/shared/repositories/prisma.respository";
import {
  ApiCallError,
  ApiCallExecutionResult,
  IApiCallHandler,
} from "./interfaces/api-call-handler.interface";
import {
  ApiEndpointConfig,
  ApiOperationConfig,
  WorkflowStep,
  WorkflowStepInstance,
} from "./interfaces/types";
import { ResponseFactory } from "@app/shared";
import { FieldMappingService } from "./field-mapping.service";
import { HttpClientService } from "./http-client.service";
import { DynamicGrpcValidationService } from "@app/shared/grpc/validation/dynamic-grpc-validation.service";

@Injectable()
export class ApiCallHandler implements IApiCallHandler {
  private readonly logger = new Logger(ApiCallHandler.name);
  private readonly repo: RepositoryService;

  constructor(
    private readonly prisma: PrismaService,
    private readonly fieldMappingService: FieldMappingService,
    private readonly httpClient: HttpClientService,
    private readonly grpcValidation: DynamicGrpcValidationService
  ) {
    this.repo = new RepositoryService(prisma);
  }

  async execute(
    workflowStepInstance: WorkflowStepInstance,
    workflowStep: WorkflowStep,
    inputData: Record<string, any>
  ): Promise<ApiCallExecutionResult> {
    const startTime = Date.now();
    let retryCount = 0;
    let apiOperation: any = null;

    try {
      // Validate inputs
      this.validateExecuteInputs(workflowStepInstance, workflowStep, inputData);

      this.logger.log(`Executing API call for step: ${workflowStep.stepCode}`, {
        stepInstanceId: workflowStepInstance.id,
        stepCode: workflowStep.stepCode,
      });

      // Step 1: Load WorkflowBinding
      const binding = await this.loadWorkflowBinding(workflowStep.id);

      // Step 2: Load API Operation
      apiOperation = await this.loadApiOperationFromBinding(binding);

      // Step 3: Load API Endpoint
      const apiEndpoint = await this.loadApiEndpoint(
        apiOperation.apiEndpointId
      );

      // Step 4: Resolve protocol and auth type
      const protocolName = await this.resolveKeyValueName(
        apiEndpoint.protocolId || apiOperation.protocolId
      );

      const authTypeName = apiEndpoint.authTypeId
        ? await this.resolveKeyValueName(apiEndpoint.authTypeId)
        : undefined;

      // Step 5: Transform Request
      const transformedRequest =
        await this.fieldMappingService.transformRequest(
          inputData,
          workflowStep?.config?.executionContext?.insurerRegistryId,
          apiOperation.apiCategoryId,
          apiOperation.requestSchemaId ?? ""
        );

      this.logger.debug(`Transformed request`, {
        inputKeys: Object.keys(inputData),
        transformedKeys: Object.keys(transformedRequest),
      });

      // // Step 6: Validate Request Schema (if defined)
      // if (apiOperation.requestSchemaId) {
      //   await this.validateRequestSchema(
      //     apiOperation.requestSchemaId,
      //     transformedRequest
      //   );
      // }

      // Step 7: Execute API Call
      const response = await this.httpClient.executeRequest(
        apiEndpoint,
        apiOperation,
        transformedRequest,
        apiEndpoint.retryPolicy,
        protocolName,
        authTypeName
      );

      retryCount = response.retryCount || 0;

      this.logger.log(`API call completed`, {
        statusCode: response.statusCode,
        duration: response.duration,
        retryCount,
      });

      // Step 8: Validate Response Schema (if defined)
      if (apiOperation.responseSchemaId) {
        await this.validateResponseSchema(
          apiOperation.responseSchemaId,
          response.body
        );
      }

      // Step 9: Transform Response
      const transformedResponse =
        await this.fieldMappingService.transformResponse(
          response.body,
          apiOperation.apiRegistryId,
          apiOperation.apiCategoryId,
          apiOperation.responseSchemaId ?? ""
        );

      this.logger.debug(`Transformed response`, {
        responseKeys: Object.keys(response.body),
        transformedKeys: Object.keys(transformedResponse),
      });

      // Step 10: Store Audit Log
      await this.storeAuditLog({
        workflowStepInstanceId: workflowStepInstance.id,
        apiOperationId: apiOperation.id,
        insurerRegistryId: apiOperation.apiRegistryId,
        requestData: transformedRequest,
        responseData: response.body,
        statusCode: response.statusCode,
        duration: Date.now() - startTime,
        retryCount,
        success: response.statusCode >= 200 && response.statusCode < 300,
      });

      return {
        success: true,
        outputData: transformedResponse,
        metadata: {
          duration: Date.now() - startTime,
          retryCount,
          statusCode: response.statusCode,
          timestamp: new Date(),
        },
      };
    } catch (error) {
      this.logger.error(`API call failed`, {
        stepCode: workflowStep.stepCode,
        error: error.message,
        stack: error.stack,
      });

      // Store error audit log
      await this.storeAuditLog({
        workflowStepInstanceId: workflowStepInstance.id,
        apiOperationId: apiOperation?.id,
        insurerRegistryId: apiOperation?.apiRegistryId,
        requestData: inputData,
        responseData: null,
        statusCode: error.response?.status,
        duration: Date.now() - startTime,
        retryCount,
        success: false,
        errorMessage: error.message,
      });

      // Re-throw if it's already a formatted error
      if (error.name === "RpcException") {
        throw error;
      }

      return {
        success: false,
        error: {
          code: "API_CALL_ERROR",
          technicalMessage: error?.message || "Unhandled API call failure",
          userMessage: "Something went wrong while processing the API call.",
          retryable: error?.response?.status >= 500,
          details: {
            statusCode: error?.response?.status,
          },
        },
        metadata: {
          duration: Date.now() - startTime,
          retryCount,
          statusCode: error.response?.status,
          timestamp: new Date(),
        },
      };
    }
  }

  private validateExecuteInputs(
    workflowStepInstance: any,
    workflowStep: any,
    inputData: Record<string, any>
  ): void {
    const errors: any = [];

    if (!workflowStepInstance || !workflowStepInstance.id) {
      errors.push({
        code: "INVALID_STEP_INSTANCE",
        message: "Workflow step instance is required",
      });
    }

    if (!workflowStep || !workflowStep.id || !workflowStep.stepCode) {
      errors.push({
        code: "INVALID_WORKFLOW_STEP",
        message: "Workflow step configuration is required",
      });
    }

    if (!inputData || typeof inputData !== "object") {
      errors.push({
        code: "INVALID_INPUT_DATA",
        message: "Input data must be a valid object",
      });
    }

    if (errors.length > 0) {
      ResponseFactory.validationError(errors, "Invalid API call parameters");
    }
  }

  private async loadWorkflowBinding(workflowStepId: string): Promise<any> {
    try {
      this.logger.debug(`Loading workflow binding`, { workflowStepId });

      const apiOperationBindingType = await this.repo.findFirst<any>(
        "orchestKeyValueStore",
        {
          code: "API_OPERATION",
          category: { code: "BIND_TYPE" },
          isActive: true,
          isDeleted: false,
        }
      );

      if (!apiOperationBindingType) {
        ResponseFactory.internalError(
          'Binding type "api_operation" not found in system configuration'
        );
      }

      const binding = await this.repo.findFirst<any>(
        "workflowBinding",
        {
          workflowStepId,
          bindingTypeId: apiOperationBindingType.id,
          isActive: true,
          isDeleted: false,
        },
        undefined,
        {
          bindingType: true,
          environment: true,
        }
      );

      if (!binding) {
        ResponseFactory.notFound(
          `No API operation binding found for workflow step: ${workflowStepId}`
        );
      }

      this.logger.debug(`Workflow binding loaded`, {
        bindingId: binding.bindingId,
        bindingType: binding.bindingType.keyName,
        environment: binding.environment.keyName,
      });

      return binding;
    } catch (error) {
      if (error.name === "RpcException") {
        throw error;
      }

      this.logger.error(`Failed to load workflow binding`, {
        workflowStepId,
        error: error.message,
        stack: error.stack,
      });

      ResponseFactory.internalError(
        `Failed to load workflow binding: ${error.message}`
      );
    }
  }

  private async loadApiOperationFromBinding(
    binding: any
  ): Promise<ApiOperationConfig> {
    try {
      this.logger.debug(`Loading API operation from binding`, {
        bindingId: binding.bindingId,
        bindingType: binding.bindingType.keyName,
      });

      const result = await this.grpcValidation.verify<any>(
        "api_engine",
        "GetApiOperation",
        { id: binding.bindingId },
        "API operation",
        { returnData: true }
      );

      if (!result) {
        ResponseFactory.notFound(
          `API operation not found for binding ID: ${binding.bindingId}`
        );
      }

      // Validate required fields
      if (
        !result.apiRegistryId ||
        !result.apiCategoryId ||
        !result.apiEndpointId
      ) {
        ResponseFactory.internalError(
          "API operation configuration is incomplete"
        );
      }

      this.logger.debug(`API operation loaded`, {
        operationId: result.id,
        operationCode: result.operationCode,
        apiRegistryId: result.apiRegistryId,
      });

      return result;
    } catch (error) {
      if (error.name === "RpcException") {
        throw error;
      }

      this.logger.error(`Failed to load API operation`, {
        bindingId: binding.bindingId,
        error: error.message,
      });

      ResponseFactory.internalError(
        `Failed to load API operation: ${error.message}`
      );
    }
  }

  private async loadApiEndpoint(
    apiEndpointId: string
  ): Promise<ApiEndpointConfig> {
    try {
      this.logger.debug(`Loading API endpoint`, { apiEndpointId });

      const result = await this.grpcValidation.verify<any>(
        "api_engine",
        "GetApiEndPoint",
        { id: apiEndpointId },
        "API endpoint",
        { returnData: true }
      );

      if (!result) {
        ResponseFactory.notFound(`API endpoint not found: ${apiEndpointId}`);
      }

      // Validate endpoint URL
      if (!result.endpointUrl) {
        ResponseFactory.internalError("API endpoint URL is missing");
      }

      this.logger.debug(`API endpoint loaded`, {
        endpointId: result.id,
        url: result.endpointUrl,
      });

      return result;
    } catch (error) {
      if (error.name === "RpcException") {
        throw error;
      }

      this.logger.error(`Failed to load API endpoint`, {
        apiEndpointId,
        error: error.message,
      });

      ResponseFactory.internalError(
        `Failed to load API endpoint: ${error.message}`
      );
    }
  }

  // private async validateRequestSchema(
  //   schemaId: string,
  //   data: Record<string, any>
  // ): Promise<void> {
  //   try {
  //     this.logger.debug(`Validating request schema`, { schemaId });

  //     const result = await this.grpcValidation.execute<any>(
  //       "api_engine",
  //       "ValidateSchema",
  //       {
  //         schemaId,
  //         data,
  //         validationType: "request",
  //       }
  //     );

  //     if (!result.isValid) {
  //       this.logger.error(`Request validation failed`, {
  //         schemaId,
  //         errors: result.errors,
  //       });
  //       ResponseFactory.validationError(
  //         result.errors || [{ code: 'SCHEMA_VALIDATION_FAILED', message: 'Request validation failed' }],
  //         'Request does not match expected schema'
  //       );
  //     }

  //     this.logger.debug(`Request schema validation passed`);
  //   } catch (error) {
  //     if (error.name === 'RpcException') {
  //       throw error;
  //     }

  //     this.logger.error(`Schema validation error`, {
  //       schemaId,
  //       error: error.message,
  //     });

  //     ResponseFactory.internalError(
  //       `Schema validation failed: ${error.message}`
  //     );
  //   }
  // }

  private async validateResponseSchema(
    schemaId: string,
    data: Record<string, any>
  ): Promise<void> {
    try {
      this.logger.debug(`Validating response schema`, { schemaId });

      const result = await this.grpcValidation.execute<any>(
        "api_engine",
        "ValidateSchema",
        {
          schemaId,
          data,
          validationType: "response",
        }
      );

      if (!result.isValid) {
        this.logger.warn(`Response validation failed`, {
          schemaId,
          errors: result.errors,
        });
        // Don't throw - log warning only for response validation
      } else {
        this.logger.debug(`Response schema validation passed`);
      }
    } catch (error) {
      this.logger.warn(`Response schema validation error`, {
        schemaId,
        error: error.message,
      });
      // Don't throw - response validation is non-blocking
    }
  }

  private async storeAuditLog(auditData: any): Promise<void> {
    try {
      await this.grpcValidation.execute<any>(
        "api_engine",
        "CreateAuditLog",
        auditData
      );

      this.logger.debug(`Audit log stored successfully`);
    } catch (error) {
      this.logger.error(`Failed to store audit log`, {
        error: error.message,
      });
      // Don't throw - audit failures shouldn't break workflow
    }
  }

  private async resolveKeyValueName(kvId: string): Promise<string> {
    try {
      const result = await this.grpcValidation.execute<any>(
        "api_engine",
        "GetApiEngineKeyValueStore",
        { id: kvId }
      );

      if (!result || !result.keyName) {
        ResponseFactory.internalError(`Key-value entry not found: ${kvId}`);
      }

      return result.keyName.toLowerCase();
    } catch (error) {
      this.logger.error(`Failed to resolve key-value name`, {
        kvId,
        error: error.message,
      });

      ResponseFactory.internalError(
        `Failed to resolve configuration: ${error.message}`
      );
    }
  }
}
