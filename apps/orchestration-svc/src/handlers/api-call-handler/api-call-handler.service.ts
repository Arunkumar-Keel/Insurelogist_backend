import { Injectable, Logger } from "@nestjs/common";
import { PrismaService } from "../../prisma/prisma.service";
import { RepositoryService } from "@app/shared/repositories/prisma.respository";
import {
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
import { AuditPublisher } from "@app/shared/audit-log/audit-publisher";

@Injectable()
export class ApiCallHandler implements IApiCallHandler {
  private readonly logger = new Logger(ApiCallHandler.name);

  constructor(
      private readonly repo: RepositoryService,
    private readonly fieldMappingService: FieldMappingService,
    private readonly httpClient: HttpClientService,
    private readonly grpcValidation: DynamicGrpcValidationService,
    private readonly auditHelper: AuditPublisher,
  ) {
  }

  async execute(
    workflowStepInstance: WorkflowStepInstance,
    workflowStep: WorkflowStep,
    workFlowInPut: Record<string, any>,
    metadata?: {
      requestId?: string;
      correlationId?: string;
      ipAddress?: string;
      userAgent?: string;
    },
  ): Promise<ApiCallExecutionResult> {
    const startTime = Date.now();
    let retryCount = 0;
    let apiOperation: any = null;

    try {
      // Validate inputs
      this.validateExecuteInputs(
        workflowStepInstance,
        workflowStep,
        workFlowInPut
      );

      this.logger.log(`Executing API call for step: ${workflowStep.stepCode}`, {
        stepInstanceId: workflowStepInstance.id,
        stepCode: workflowStep.stepCode,
      });

      // Step 1: Load WorkflowBinding
      const binding = await this.loadWorkflowBinding(workflowStep.id);

      // Step 2: Load API Operation
      apiOperation = await this.loadApiOperationFromBinding(binding);
        console.log('apiOperationapiOperation', apiOperation);
        
      // Step 3: Load API Endpoint
      const apiEndpoint = await this.loadApiEndpoint(
        apiOperation.apiEndpointId,
      );

      // Step 4: Resolve protocol and auth type
      const protocolName = await this.resolveKeyValueName(
        apiOperation.protocolId,
      );
      
      const authTypeName = apiEndpoint.authTypeId
        ? await this.resolveKeyValueName(apiEndpoint.authTypeId)
        : undefined;

      console.log("workFlowInPutworkFlowInPut", workFlowInPut);

      // Step 5: Transform Request
      const transformedRequest =
        await this.fieldMappingService.transformRequest(
          workFlowInPut,
          apiOperation?.apiRegistry?.iRegistryId,
          apiOperation.apiCategoryId,
          apiOperation.requestSchemaId ?? "",
        );

//       let transformedRequest : any = {
//   "Root": {
//     "Uid": "86519619186768875",
//     "VendorCode": "Webagg",
//     "VendorUserId": "Webagg",
//     "PolicyHeader": {
//       "PolicyStartDate": "28/03/2025",
//       "PolicyEndDate": "27/03/2026",
//       "AgentCode": "60001464",
//       "BranchCode": "10",
//       "MajorClass": "MOT",
//       "ContractType": "FCV",
//       "METHOD": "ENQ",
//       "PolicyIssueType": "I",
//       "PolicyNo": "",
//       "ClientID": "",
//       "ReceiptNo": ""
//     },
//     "POS_MISP": {
//       "Type": "",
//       "PanNo": ""
//     },
//     "Client": {
//       "ClientCategory": "",
//       "ClientType": "I",
//       "CreationType": "C",
//       "Salutation": "",
//       "FirstName": "",
//       "LastName": "",
//       "DOB": "",
//       "Gender": "",
//       "MaritalStatus": "",
//       "Occupation": "",
//       "PANNo": "",
//       "GSTIN": "",
//       "AadharNo": "",
//       "EIANo": "",
//       "CKYCNo": "",
//       "CKYCRefNo": "",
//       "Address1": {
//         "AddrLine1": "",
//         "AddrLine2": "",
//         "Landmark": "",
//         "Pincode": "",
//         "City": "",
//         "State": "",
//         "Country": "",
//         "AddressType": "",
//         "HomeTelNo": "",
//         "OfficeTelNo": "",
//         "FAXNO": "",
//         "MobileNo": "",
//         "EmailAddr": ""
//       },
//       "Address2": {
//         "AddrLine1": "",
//         "AddrLine2": "",
//         "AddrLine3": "",
//         "Landmark": "",
//         "Pincode": "",
//         "City": "",
//         "State": "",
//         "Country": "",
//         "AddressType": "",
//         "HomeTelNo": "",
//         "OfficeTelNo": "",
//         "FAXNO": "",
//         "MobileNo": "",
//         "EmailAddr": ""
//       },
//       "VIPFlag": "N",
//       "VIPCategory": ""
//     },
//     "Receipt": {
//       "UniqueTranKey": "",
//       "CheckType": "",
//       "BSBCode": "",
//       "TransactionDate": "",
//       "ReceiptType": "",
//       "Amount": "",
//       "TCSAmount": "",
//       "TranRefNo": "",
//       "TranRefNoDate": "",
//       "PGType": ""
//     },
//     "Risk": {
//       "RiskType": "FPC",
//       "Zone": "A",
//       "Cover": "CO",
//       "Vehicle": {
//         "TypeOfVehicle": "",
//         "VehicleClass": "CB",
//         "RTOCode": "MH07",
//         "Make": "BAJAJ AUTO",
//         "ModelCode": "BA0275",
//         "RegistrationNo": "",
//         "RegistrationDate": "27/03/2025",
//         "ManufacturingYear": "2025",
//         "FuelType": "L",
//         "CNGOrLPG": {
//           "InbuiltKit": "Y",
//           "IVDOfCNGOrLPG": ""
//         },
//         "EngineNo": "",
//         "ChassiNo": "",
//         "CubicCapacity": "200",
//         "SeatingCapacity": "4",
//         "IDV": "0",
//         "GrossWeigh": "698",
//         "CarriageCapacityFlag": "",
//         "ValidPUC": "N",
//         "TrailerTowedBy": "",
//         "TrailerRegNo": "",
//         "NoOfTrailer": "",
//         "TrailerValLimPaxIDVDays": "",
//         "TrailerChassisNo": "",
//         "TrailerMfgYear": "",
//         "SchoolBusFlag": "",
//         "BancaSegment": ""
//       },
//       "InterestParty": {
//         "Code": "",
//         "BankName": ""
//       },
//       "AdditionalBenefit": {
//         "Discount": "",
//         "ElectricalAccessoriesValues": "10000",
//         "NonElectricalAccessoriesValues": "10000",
//         "FibreGlassTank": "",
//         "GeographicalArea": "",
//         "PACoverForUnnamedPassengers": "",
//         "LegalLiabilitytoPaidDriver": "1",
//         "LegalLiabilityForOtherEmployees": "",
//         "LegalLiabilityForNonFarePayingPassengers": "",
//         "UseForHandicap": "",
//         "AntiThiefDevice": "",
//         "NCB": "0",
//         "RestrictedTPPD": "",
//         "PrivateCommercialUsage": "",
//         "CPAYear": "",
//         "CPADisc": "",
//         "IMT23": "",
//         "CPAReq": "Y",
//         "CPA": {
//           "CPANomName": "Dummy Name",
//           "CPANomAge": "30",
//           "CPANomAgeDet": "Y",
//           "CPANomPerc": "100",
//           "CPARelation": "SPOU",
//           "CPAAppointeeName": "Dummy Name",
//           "CPAAppointeRel": "WIFE"
//         },
//         "NPAReq": "",
//         "NPA": {
//           "NPAName": "",
//           "NPALimit": "",
//           "NPANomName": "",
//           "NPANomAge": "",
//           "NPANomAgeDet": "",
//           "NPARel": "",
//           "NPAAppinteeName": "",
//           "NPAAppinteeRel": ""
//         },
//         "ExistingPACover": "N",
//         "PA": {
//           "InsurerName": "",
//           "ExistingPAPolicyNo": "",
//           "ExistingPASumInsured": "",
//           "AlternatePolicyExpiryDate": "",
//           "ValidLicense": ""
//         },
//         "ZIMT34ID": ""
//       },
//       "AddonReq": "",
//       "Addon": {
//         "CoverCode": ""
//       },
//       "PreviousTPInsDtls": {
//         "PreviousInsurer": "",
//         "TPPolicyNumber": "",
//         "TPPolicyEffdate": "",
//         "TPPolicyExpiryDate": ""
//       },
//       "PreviousInsDtls": {
//         "UsedCar": "N",
//         "UsedCarList": {
//           "PurchaseDate": "",
//           "InspectionRptNo": "",
//           "InspectionDt": ""
//         },
//         "RollOver": "N",
//         "RollOverList": {
//           "PolicyNo": "",
//           "InsuredName": "",
//           "PreviousPolExpDt": "",
//           "ClientCode": "",
//           "Address1": "",
//           "Address2": "",
//           "Address3": "",
//           "Address4": "",
//           "Address5": "",
//           "PinCode": "400002",
//           "InspectionRptNo": "",
//           "InspectionDt": "",
//           "NCBDeclartion": "",
//           "ClaimInExpiringPolicy": "",
//           "NCBInExpiringPolicy": "",
//           "PreviousPolStartDt": "",
//           "TypeOfDoc": "",
//           "NoOfClaims": ""
//         },
//         "NewVehicle": "Y",
//         "NewVehicleList": {
//           "InspectionRptNo": "",
//           "InspectionDt": ""
//         }
//       },
//       "ZLLOTFLG": "",
//       "GARAGE": "",
//       "ZREFRA": "",
//       "ZREFRB": "",
//       "ZIDVBODY": "",
//       "COVERNT": "",
//       "CNTISS": "",
//       "ZCVNTIME": "",
//       "AddressSeqNo": ""
//     }
//   }
// }


console.log(
  "transformedRequesttransformedRequest",
  JSON.stringify(transformedRequest, null, 2)
);

      this.logger.debug(`Transformed request`, {
        inputKeys: Object.keys(workFlowInPut),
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
        authTypeName,
      );

      console.log('responseresponseresponse', response);
      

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
          response.body,
        );
      }

 // COMMENTED OUT - Response transformation skipped, using direct API response
      // const insurerRegistryId =
      //   apiOperation?.apiRegistry?.iRegistryId;
      // if (!insurerRegistryId) {
      //   ResponseFactory.internalError(
      //     "Insurer registry ID missing in workflow execution context",
      //   );
      // } 

      // Step 9: Transform Response (COMMENTED OUT - Using direct API response)
      // const transformedResponse =
      //   await this.fieldMappingService.transformResponse(
      //     response.body,
      //     insurerRegistryId,
      //     apiOperation.apiCategoryId,
      //     apiOperation.responseSchemaId ?? "",
      //   );

      // Use direct API response instead of transformed response
      const transformedResponse = response.body;


      this.logger.debug(`Transformed response`, {
        responseKeys: Object.keys(response.body),
        transformedKeys: Object.keys(transformedResponse),
      });

      await this.auditHelper
        .log({
          actionDesc: "API_CALL_SUCCESS",
          sourceService: "orchestration-svc",
          severity: "INFO",
          metadata: {
            stepInstanceId: workflowStepInstance.id,
            stepCode: workflowStep.stepCode,
            apiOperationId: apiOperation.id,
            apiOperationCode: apiOperation.operationCode,
            insurerRegistryId: apiOperation.apiRegistryId,
            statusCode: response.statusCode,
            duration: Date.now() - startTime,
            retryCount,
            success: true,
          },
          requestId: metadata?.requestId,
          correlationId: metadata?.correlationId,
          ipAddress: metadata?.ipAddress,
          userAgent: metadata?.userAgent,
        })
        .catch((err) =>
          this.logger.error({ action: "AUDIT_LOG_FAILED", error: err.message }),
        );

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
      const validationErrors =
        error.validationErrors || error.error?.errors || error.errors || [];
      this.logger.error(`API call failed`, {
        stepCode: workflowStep.stepCode,
        stepInstanceId: workflowStepInstance.id,
        error: error.message,
        errorName: error.name,
        validationErrors: validationErrors,
        stack: error.stack,
      });
      if (validationErrors.length > 0) {
        this.logger.error(`Validation errors detected:`, {
          stepCode: workflowStep.stepCode,
          count: validationErrors.length,
          errors: validationErrors.map((err: any) => ({
            code: err.code,
            message: err.message,
            fieldPath: err.fieldPath || err.field,
            stage: err.stage,
            value: err.value,
          })),
        });

        // Log as formatted JSON for easy reading
        console.error(
          "❌ Validation Errors:",
          JSON.stringify(validationErrors, null, 2),
        );
      }

      await this.auditHelper
        .log({
          actionDesc: "API_CALL_FAILED",
          sourceService: "orchestration-svc",
          severity: "ERROR",
          metadata: {
            stepInstanceId: workflowStepInstance.id,
            stepCode: workflowStep.stepCode,
            apiOperationId: apiOperation?.id,
            apiOperationCode: apiOperation?.operationCode,
            insurerRegistryId: apiOperation?.apiRegistryId,
            statusCode: error.response?.status,
            duration: Date.now() - startTime,
            retryCount,
            success: false,
            error: error.message,
            errorType: error.name,
            // Include validation errors in audit
            validationErrors: validationErrors,
            validationErrorCount: validationErrors.length,
            // Include input data keys for debugging
            inputDataKeys: Object.keys(workFlowInPut),
          },
          requestId: metadata?.requestId,
          correlationId: metadata?.correlationId,
          ipAddress: metadata?.ipAddress,
          userAgent: metadata?.userAgent,
        })
        .catch((err) =>
          this.logger.error({
            action: "AUDIT_LOG_FAILED",
            error: err.message,
          }),
        );

      // Re-throw if it's already a formatted error
      if (error.name === "RpcException") {
        throw error;
      }

      return {
        success: false,
        error: {
          code: "API_CALL_ERROR",
          message: error?.message || "Unhandled API call failure",
          userMessage:
            validationErrors.length > 0
              ? `Validation failed: ${validationErrors.map((e: any) => e.message).join(", ")}`
              : "Something went wrong while processing the API call.",
          retryable: error?.response?.status >= 500,
          details: {
            statusCode: error?.response?.status,
            validationErrors: validationErrors,
            errorType: error.name,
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
    workFlowInPut: Record<string, any>,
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

    if (!workFlowInPut || typeof workFlowInPut !== "object") {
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
          category: { code: "WO_BI_TY_004" },
          isActive: true,
          isDeleted: false,
        },
      );

      if (!apiOperationBindingType) {
        ResponseFactory.internalError(
          'Binding type "api_operation" not found in system configuration',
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
        },
      );
      if (!binding) {
        this.logger.error("Workflow binding not found", {
          workflowStepId,
          bindingTypeId: apiOperationBindingType.id,
        });
        ResponseFactory.notFound(
          `No API operation binding found for workflow step: ${workflowStepId}`,
        );
      }

      if (!binding.environmentId) {
        this.logger.error("Environment ID missing in binding", {
          workflowStepId,
          bindingId: binding.id,
        });
        ResponseFactory.internalError(
          `Environment ID is missing in workflow binding for step: ${workflowStepId}`,
        );
      }
      const environment = await this.grpcValidation.verify(
        "api_engine",
        "GetApiEngineKeyValueStore",
        { id: binding.environmentId },
        "environment",
        { returnData: true },
      );

      if (!environment) {
        this.logger.error("Environment not found", {
          environmentId: binding.environmentId,
          workflowStepId,
        });
        ResponseFactory.notFound(
          `Environment not found for ID: ${binding.environmentId}`,
        );
      }

      if (!environment.keyName) {
        this.logger.error("Environment keyName missing", {
          environmentId: binding.environmentId,
          environment,
        });
        ResponseFactory.internalError(
          `Environment keyName is missing for environment ID: ${binding.environmentId}`,
        );
      }

      // Attach environment to binding object
      binding.environment = environment;

      this.logger.debug(`Workflow binding loaded successfully`, {
        bindingId: binding.bindingId,
        bindingType: binding.bindingType.keyName,
        environmentId: environment.id,
        environmentKeyName: environment.keyName,
        environmentCode: environment.code,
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
        `Failed to load workflow binding: ${error.message}`,
      );
    }
  }

  private async loadApiOperationFromBinding(
    binding: any,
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
        { returnData: true },
      );
      console.log('resultresultresult', result);
      

      if (!result) {
        ResponseFactory.notFound(
          `API operation not found for binding ID: ${binding.bindingId}`,
        );
      }

      // Validate required fields
      if (
        !result.apiRegistryId ||
        !result.apiCategoryId ||
        !result.apiEndpointId
      ) {
        ResponseFactory.internalError(
          "API operation configuration is incomplete",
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
        `Failed to load API operation: ${error.message}`,
      );
    }
  }

  private async loadApiEndpoint(
    apiEndpointId: string,
  ): Promise<ApiEndpointConfig> {
    try {
      this.logger.debug(`Loading API endpoint`, { apiEndpointId });

      const result = await this.grpcValidation.verify<any>(
        "api_engine",
        "GetApiEndPoint",
        { id: apiEndpointId },
        "API endpoint",
        { returnData: true },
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
        `Failed to load API endpoint: ${error.message}`,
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
    data: Record<string, any>,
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
        },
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
        auditData,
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
        { id: kvId },
      );

      if (!result || !result.code) {
        ResponseFactory.internalError(`Key-value entry not found: ${kvId}`);
      }

      return result.code;
    } catch (error) {
      this.logger.error(`Failed to resolve key-value name`, {
        kvId,
        error: error.message,
      });

      ResponseFactory.internalError(
        `Failed to resolve configuration: ${error.message}`,
      );
    }
  }
}
