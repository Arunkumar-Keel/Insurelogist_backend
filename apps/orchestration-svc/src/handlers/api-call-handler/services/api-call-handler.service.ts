import { Injectable, Logger } from '@nestjs/common';
import { ApiCallError, ApiCallExecutionResult, IApiCallHandler } from '../interfaces/api-call-handler.interface';
import { FieldMappingService } from './field-mapping.service';
import { HttpClientService } from './http-client.service';
import { ApiEndpointConfig, ApiOperationConfig, WorkflowStep, WorkflowStepInstance } from '../interfaces/types';
import { DynamicGrpcValidationService } from '../../../../../../libs/grpc/dynamic-grpc-validation.service';
import { ResponseFactory } from '@app/shared';

@Injectable()
export class ApiCallHandler implements IApiCallHandler {
  private readonly logger = new Logger(ApiCallHandler.name);

  constructor(
    private readonly fieldMappingService: FieldMappingService,
    private readonly httpClient: HttpClientService,
    private readonly grpcValidation: DynamicGrpcValidationService
  ) {}

  async execute(
    workflowStepInstance: WorkflowStepInstance,
    workflowStep: WorkflowStep,
    inputData: Record<string, any>
  ): Promise<ApiCallExecutionResult> {
    const startTime = Date.now();
    let retryCount = 0;

    try {
      this.logger.log(`Executing API call for step: ${workflowStep.stepCode}`, {
        stepInstanceId: workflowStepInstance.id,
        stepCode: workflowStep.stepCode
      });

      // Step 1: Load API Operation Config from API Engine via gRPC
      const apiOperation = await this.loadApiOperation(workflowStep.config);
      
      // Step 2: Load API Endpoint Config
      const apiEndpoint = await this.loadApiEndpoint(apiOperation.apiEndpointId);

// ADD THIS - Step 2.5: Resolve protocol and auth type
const protocolName = await this.resolveKeyValueName(
  apiOperation.protocolId || apiEndpoint.protocolId
);

const authTypeName = apiEndpoint.authTypeId 
  ? await this.resolveKeyValueName(apiEndpoint.authTypeId)
  : undefined;

      // // Step 3: Load Field Mappings for Request
      // const requestMappings = await this.fieldMappingService.loadFieldMappings(
      //   apiOperation.apiRegistryId,
      //   apiOperation.apiCategoryId,
      //   'request'
      // );

      // Step 4: Transform Input Data (Internal → External)
      const transformedRequest = await this.fieldMappingService.transformRequest(
        inputData,
        apiOperation.apiRegistryId,
        apiOperation.apiCategoryId,
        // requestMappings
      );

      this.logger.debug(`Transformed request`, {
        inputData,
        transformedRequest
      });

      // Step 5: Validate Request Schema (if defined)
      if (apiOperation.requestSchemaId) {
        await this.validateRequestSchema(apiOperation.requestSchemaId, transformedRequest);
      }

      // Step 6: Execute API Call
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
        retryCount
      });

      // Step 7: Validate Response Schema (if defined)
      if (apiOperation.responseSchemaId) {
        await this.validateResponseSchema(apiOperation.responseSchemaId, response.body);
      }

      // // Step 8: Load Field Mappings for Response
      // const responseMappings = await this.fieldMappingService.loadFieldMappings(
      //   apiOperation.apiRegistryId,
      //   apiOperation.apiCategoryId,
      //   'response'
      // );

      // Step 9: Transform Response Data (External → Internal)
       const transformedResponse = await this.fieldMappingService.transformResponse(
       response.body,
       apiOperation.apiRegistryId,   
       apiOperation.apiCategoryId,    
      //  responseMappings
      );

      this.logger.debug(`Transformed response`, {
        responseBody: response.body,
        transformedResponse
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
        success: response.statusCode >= 200 && response.statusCode < 300
      });

      // Step 11: Return Result
      return {
        success: true,
        // outputData: transformedResponse,
        metadata: {
          duration: Date.now() - startTime,
          retryCount,
          statusCode: response.statusCode,
          timestamp: new Date()
        }
      };

    } catch (error) {
      this.logger.error(`API call failed`, {
        stepCode: workflowStep.stepCode,
        error: error.message,
        stack: error.stack
      });

      // Store error audit log
      await this.storeAuditLog({
        workflowStepInstanceId: workflowStepInstance.id,
        apiOperationId: workflowStep.config?.operationCode,
        insurerRegistryId: workflowStep.config?.insurerRegistryId,
        requestData: inputData,
        responseData: null,
        statusCode: error.response?.status,
        duration: Date.now() - startTime,
        retryCount,
        success: false,
        errorMessage: error.message
      });

      return {
        success: false,
        error: this.mapError(error),
        metadata: {
          duration: Date.now() - startTime,
          retryCount,
          statusCode: error.response?.status,
          timestamp: new Date()
        }
      };
    }
  }

  /**
   * Load API Operation Config from API Engine Service via gRPC
   */
  private async loadApiOperation(stepConfig: any): Promise<ApiOperationConfig> {
    try {
      this.logger.debug(`Loading API operation`, {
        operationCode: stepConfig.operationCode,
        insurerRegistryId: stepConfig.insurerRegistryId
      });

      const result = await this.grpcValidation.execute<any>(
        'api_engine',
        'GetApiOperation',
        {
          operationCode: stepConfig.operationCode,
          apiRegistryId: stepConfig.insurerRegistryId,
          isActive: true,
          isDeleted: false
        }
      );

      if (!result?.apiOperation) {
        throw new Error(
          `API Operation not found for code: ${stepConfig.operationCode}, ` +
          `registry: ${stepConfig.insurerRegistryId}`
        );
      }

      this.logger.debug(`API operation loaded`, {
        operationId: result.apiOperation.id,
        operationCode: result.apiOperation.operationCode
      });

      return result.apiOperation;
    } catch (error) {
      this.logger.error(`Failed to load API operation`, {
        operationCode: stepConfig.operationCode,
        insurerRegistryId: stepConfig.insurerRegistryId,
        error: error.message,
        stack: error.stack
      });
      throw new Error(`Failed to load API operation: ${error.message}`);
    }
  }

  /**
   * Load API Endpoint Config from API Engine Service via gRPC
   */
  private async loadApiEndpoint(apiEndpointId: string): Promise<ApiEndpointConfig> {
    try {
      this.logger.debug(`Loading API endpoint`, { apiEndpointId });

      const result = await this.grpcValidation.execute<any>(
        'api_engine',
        'GetApiEndpoint',
        {
          id: apiEndpointId,
          isActive: true,
          isDeleted: false
        }
      );

      if (!result?.apiEndpoint) {
        throw new Error(`API Endpoint not found: ${apiEndpointId}`);
      }

      this.logger.debug(`API endpoint loaded`, {
        endpointId: result.apiEndpoint.id,
        url: result.apiEndpoint.endpointUrl
      });

      return result.apiEndpoint;
    } catch (error) {
      this.logger.error(`Failed to load API endpoint`, {
        apiEndpointId,
        error: error.message,
        stack: error.stack
      });
      throw new Error(`Failed to load API endpoint: ${error.message}`);
    }
  }

  /**
   * Validate Request against Schema via gRPC
   */
  private async validateRequestSchema(schemaId: string, data: Record<string, any>): Promise<void> {
    try {
      this.logger.debug(`Validating request schema`, { schemaId });

      const result = await this.grpcValidation.execute<any>(
        'api_engine',
        'ValidateSchema',
        {
          schemaId,
          data,
          validationType: 'request'
        }
      );

      if (!result.isValid) {
        this.logger.error(`Request validation failed`, {
          schemaId,
          errors: result.errors
        });
        throw ResponseFactory.error(`Request validation failed: ${JSON.stringify(result.errors)}`);
      }

      this.logger.debug(`Request schema validation passed`);
    } catch (error) {
      this.logger.error(`Schema validation error`, {
        schemaId,
        error: error.message
      });
      throw ResponseFactory.internalError(`Schema validation failed: ${error.message}`);
    }
  }

  /**
   * Validate Response against Schema via gRPC
   */
  private async validateResponseSchema(schemaId: string, data: Record<string, any>): Promise<void> {
    try {
      this.logger.debug(`Validating response schema`, { schemaId });

      const result = await this.grpcValidation.execute<any>(
        'api_engine',
        'ValidateSchema',
        {
          schemaId,
          data,
          validationType: 'response'
        }
      );

      if (!result.isValid) {
        this.logger.warn(`Response validation failed`, {
          schemaId,
          errors: result.errors
        });
        // Don't throw - log warning and continue
      } else {
        this.logger.debug(`Response schema validation passed`);
      }
    } catch (error) {
      this.logger.warn(`Response schema validation error`, {
        schemaId,
        error: error.message
      });
    }
  }

  /**
   * Store Audit Log via gRPC
   */
  private async storeAuditLog(auditData: any): Promise<void> {
    try {
      this.logger.debug(`Storing audit log`, {
        workflowStepInstanceId: auditData.workflowStepInstanceId,
        success: auditData.success
      });

      await this.grpcValidation.execute<any>(
        'api_engine',
        'CreateAuditLog',
        auditData
      );

      this.logger.debug(`Audit log stored successfully`);
    } catch (error) {
      this.logger.error(`Failed to store audit log`, {
        error: error.message
      });
      // Don't throw - audit log failure shouldn't break the workflow
    }
  }

  /**
   * Map technical errors to user-friendly messages
   */
  private mapError(error: any): ApiCallError {
    const statusCode = error.response?.status;
    
    // Network errors
    if (error.code === 'ECONNREFUSED') {
      return {
        code: 'CONNECTION_REFUSED',
        technicalMessage: error.message,
        userMessage: 'Unable to connect to insurance provider. Please try again later.',
        retryable: true
      };
    }

    if (error.code === 'ETIMEDOUT') {
      return {
        code: 'TIMEOUT',
        technicalMessage: error.message,
        userMessage: 'Request timed out. Please try again.',
        retryable: true
      };
    }

    // HTTP status codes
    if (statusCode === 400) {
      return {
        code: 'BAD_REQUEST',
        technicalMessage: error.response?.data?.message || error.message,
        userMessage: 'Invalid request data. Please check your input.',
        retryable: false,
        details: error.response?.data
      };
    }

    if (statusCode === 401 || statusCode === 403) {
      return {
        code: 'AUTHENTICATION_FAILED',
        technicalMessage: error.message,
        userMessage: 'Authentication failed. Please contact support.',
        retryable: false
      };
    }

    if (statusCode === 404) {
      return {
        code: 'NOT_FOUND',
        technicalMessage: error.message,
        userMessage: 'Requested resource not found.',
        retryable: false
      };
    }

    if (statusCode === 429) {
      return {
        code: 'RATE_LIMIT_EXCEEDED',
        technicalMessage: error.message,
        userMessage: 'Too many requests. Please try again in a few minutes.',
        retryable: true
      };
    }

    if (statusCode >= 500) {
      return {
        code: 'SERVER_ERROR',
        technicalMessage: error.message,
        userMessage: 'Insurance provider server error. Please try again later.',
        retryable: true,
        details: error.response?.data
      };
    }

    // Circuit breaker
    if (error.message?.includes('Circuit breaker')) {
      return {
        code: 'CIRCUIT_BREAKER_OPEN',
        technicalMessage: error.message,
        userMessage: 'Service temporarily unavailable. Please try again in a few minutes.',
        retryable: true
      };
    }

    // Generic error
    return {
      code: 'UNKNOWN_ERROR',
      technicalMessage: error.message,
      userMessage: 'An unexpected error occurred. Please try again or contact support.',
      retryable: false,
      details: error.response?.data
    };
  }
  private async resolveKeyValueName(kvId: string): Promise<string> {
  const result = await this.grpcValidation.execute<any>(
    'api_engine',
    'GetKeyValueById',
    { id: kvId }
  );
  return result.keyValue.keyName.toLowerCase();
}
}


