import { Injectable, Logger } from "@nestjs/common";
import * as fs from "fs";
import * as path from "path";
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
import { RedisService } from "@app/shared/redis/redis.service";

@Injectable()
export class ApiCallHandler implements IApiCallHandler {
  private readonly logger = new Logger(ApiCallHandler.name);

  constructor(
    private readonly repo: RepositoryService,
    private readonly fieldMappingService: FieldMappingService,
    private readonly httpClient: HttpClientService,
    private readonly grpcValidation: DynamicGrpcValidationService,
    private readonly auditHelper: AuditPublisher,
    private readonly redis: RedisService,
  ) { }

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
    let apiEndpoint: any = null;
    let endpointToExecute: any = null;
    let apiRegistryData: any = null;
    let transformedRequest: any = null;

    const instanceKey =
      workFlowInPut?.instanceKey ||
      workFlowInPut?.workFlowInPut?.instanceKey ||
      workflowStepInstance?.instanceKey ||
      undefined;

    const workflowInstanceId =
      workflowStepInstance.workflowInstanceId ||
      workflowStep?.config?.executionContext?.workflowInstanceId;

    try {

      // Validate inputs
      this.validateExecuteInputs(
        workflowStepInstance,
        workflowStep,
        workFlowInPut,
      );

      this.logger.log(`Executing API call for step: ${workflowStep.stepCode}`, {
        stepInstanceId: workflowStepInstance.id,
        stepCode: workflowStep.stepCode,
        workflowInstanceId,
      });

      // Step 1: Load WorkflowBinding
      const binding = await this.loadWorkflowBinding(workflowStep.id);

      // Step 2: Load API Operation
      apiOperation = await this.loadApiOperationFromBinding(binding);

      // Step 3: Load API Endpoint
      apiEndpoint = await this.loadApiEndpoint(
        apiOperation.apiEndpointId,
      );

      if (apiEndpoint.apiRegistryId !== apiOperation.apiRegistryId) {
        this.logger.error(
          "API registry ID mismatch between operation and endpoint",
          {
            apiOperationId: apiOperation.id,
            apiEndpointId: apiEndpoint.id,
            operationRegistryId: apiOperation.apiRegistryId,
            endpointRegistryId: apiEndpoint.apiRegistryId,
          },
        );
      }

      if (apiEndpoint.apiRegistryId) {
        apiRegistryData = await this.grpcValidation.verify(
          "api_engine",
          "GetApiRegistry",
          { id: apiEndpoint.apiRegistryId },
          "API registry",
          { returnData: true },
        );
      }

      // Step 4: Resolve protocol and auth type
      const protocolName = await this.resolveKeyValueName(
        apiOperation.protocolId,
      );

      const authTypeName = apiEndpoint.authTypeId
        ? await this.resolveKeyValueName(apiEndpoint.authTypeId)
        : undefined;

      // console.log("workFlowInPutworkFlowInPut", workFlowInPut);

      // Step 5: Transform Request
      // const transformedRequest =
      //   await this.fieldMappingService.transformRequest(
      //     workFlowInPut,
      //     apiOperation?.apiRegistry?.iRegistryId,
      //     apiOperation.apiCategoryId,
      //     apiOperation.requestSchemaId ?? "",
      //     workflowInstanceId,
      //     apiRegistryData.gSubProductId
      //   );
      const hasRequestSchema = !!apiOperation.requestSchemaId?.trim();

      if (!hasRequestSchema) {
        this.logger.debug(
          "Skipping request transformation — no requestSchemaId, passing raw input",
          {
            operationCode: apiOperation.operationCode,
            pathTemplate: apiOperation.pathTemplate,
          },
        );
        transformedRequest = workFlowInPut;
      } else {
        transformedRequest = await this.fieldMappingService.transformRequest(
          workFlowInPut,
          apiOperation?.apiRegistry?.iRegistryId,
          apiOperation.apiCategoryId,
          apiOperation.requestSchemaId,
          workflowInstanceId,
          apiRegistryData?.gSubProductId,
          apiRegistryData?.gProductId,
          apiRegistryData?.variantId,
          apiOperation?.operationCode,
          workflowStep?.stepCode,
        );
      }
      

      this.logger.debug("Transformed request", {
        inputKeys: Object.keys(workFlowInPut),
        transformedKeys: Object.keys(transformedRequest),
        workflowInstanceId,
        skippedMapping: !hasRequestSchema,
      });
      this.logger.debug(`Transformed request`, {
        inputKeys: Object.keys(workFlowInPut),
        transformedKeys: Object.keys(transformedRequest),
        workflowInstanceId,
      });

      // Step 6: Validate Request Schema (if defined)
      // if (apiOperation.requestSchemaId) {
      //   await this.validateRequestSchema(
      //     apiOperation.requestSchemaId,
      //     transformedRequest
      //   );
      // }

      // Step 7: Execute API Call
      const instance = workflowInstanceId
        ? await this.repo.findActiveById<any>(
          "workflowInstance",
          workflowInstanceId,
        )
        : null;

      // WHY: Merge workFlowInPut into contextData so root request parameters (e.g., proposerPinCode,
      // basicDetails, coverType) are accessible throughout headers building, url interpolation, and step execution
      const contextData = {
        ...(typeof instance?.contextData === "string"
          ? JSON.parse(instance.contextData)
          : instance?.contextData || {}),
        ...workFlowInPut,
      };

      // Changes made for Liberty: handle double-stringified step config JSON safely
      let stepConfig =
        typeof workflowStep.config === "string"
          ? JSON.parse(workflowStep.config || "{}")
          : workflowStep.config || {};
      if (typeof stepConfig === "string") {
        try {
          stepConfig = JSON.parse(stepConfig);
        } catch {
        }
      }

      // Generic URL variables resolver from workflowStep.config
      if (stepConfig?.urlVariables && typeof stepConfig.urlVariables === "object") {
        const mergedForUrl = {
          ...contextData,
          ...workFlowInPut,
          ...transformedRequest,
        };

        for (const [varName, varDef] of Object.entries(
          stepConfig.urlVariables as Record<string, any>,
        )) {
          const candidateFields: string[] = [];
          if (Array.isArray(varDef?.sourceFields)) {
            candidateFields.push(...varDef.sourceFields);
          } else if (typeof varDef?.sourceField === "string") {
            candidateFields.push(
              ...varDef.sourceField.split(",").map((s: string) => s.trim()),
            );
          }

          let rawValue = "";
          for (const f of candidateFields) {
            const val = mergedForUrl[f];
            if (val !== undefined && val !== null && String(val).trim() !== "") {
              rawValue = String(val).trim();
              break;
            }
          }

          let resolvedVal: string | undefined = undefined;
          if (varDef?.mappings && typeof varDef.mappings === "object") {
            const upperRaw = rawValue.toUpperCase();
            const entries = Object.entries(
              varDef.mappings as Record<string, string>,
            );
            const exactMatch = entries.find(
              ([mapKey]) => mapKey.toUpperCase() === upperRaw,
            );
            const substringMatch = !exactMatch
              ? entries.find(([mapKey]) =>
                  upperRaw.includes(mapKey.toUpperCase()),
                )
              : undefined;
            resolvedVal = (exactMatch ?? substringMatch)?.[1];
          }

          const finalVal =
            resolvedVal ?? varDef?.defaultValue ?? (rawValue || undefined);
          if (finalVal !== undefined) {
            contextData[varName] = finalVal;
          }
        }
      }

      endpointToExecute = apiEndpoint;
      if (apiEndpoint.endpointUrl && apiEndpoint.endpointUrl.includes("{")) {
        const toSnakeCase = (str: string) =>
          str.replace(/[A-Z]/g, (letter) => `_${letter.toLowerCase()}`);

        const mergedForUrl = {
          ...contextData,
          ...workFlowInPut,
          ...transformedRequest,
        };

        const lookup: Record<string, any> = {};
        for (const [k, v] of Object.entries(mergedForUrl)) {
          if (v !== undefined && v !== null && String(v).trim() !== "") {
            lookup[k] = v;
            lookup[toSnakeCase(k)] = v;
          }
        }
        for (const [k, v] of Object.entries(contextData)) {
          if (v !== undefined && v !== null && String(v).trim() !== "") {
            lookup[k] = v;
            lookup[toSnakeCase(k)] = v;
          }
        }

        const resolvedEndpointUrl = apiEndpoint.endpointUrl
          .replace(/\{(\w+)\}/g, (match, placeholder) => {
            const val = lookup[placeholder];
            return val !== undefined && val !== null
              ? encodeURIComponent(String(val))
              : match;
          })
          .trim();

        endpointToExecute = {
          ...apiEndpoint,
          endpointUrl: resolvedEndpointUrl,
        };
      }

      // Changes made for Liberty: avoid sending full context as GET query params when URL already has query string and no request schema
      const requestPayloadForCall =
        (apiEndpoint?.method === "GET" || apiOperation?.httpMethod?.code === "GET") &&
          !hasRequestSchema &&
          endpointToExecute?.endpointUrl?.includes("?")
          ? undefined
          : transformedRequest;

      const response = await this.httpClient.executeRequest(
        endpointToExecute,
        apiOperation,
        requestPayloadForCall,
        apiEndpoint.retryPolicy,
        protocolName,
        authTypeName,
        contextData,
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
          response.body,
        );
      }
      const insurerRegistryId = apiOperation?.apiRegistry?.iRegistryId;
      if (!insurerRegistryId) {
        ResponseFactory.internalError(
          "Insurer registry ID missing in workflow execution context",
        );
      }

      // console.log('response.body response.body',  JSON.stringify(response.body, null, 2));

      const skipResponseMapping = stepConfig?.skipResponseMapping === true;
      const mappingResponseBody = this.decodeConfiguredResponseBody(
        response.body,
        apiOperation.encryptionLayers,
      );
      let transformedResponse;

      if (skipResponseMapping) {
        this.logger.debug("Skipping response mapping due to step config");
        try {
          transformedResponse =
            typeof response.body === "string"
              ? JSON.parse(response.body)
              : response.body;

          // ─────────────────────────────────────────────────────────────────────────────
          // WHY: Nested Path Resolution and Token Propagation in persistFields
          // - Many insurer auth endpoints (e.g. Care Rule Engine Token) return tokens inside nested paths
          //   like `response.token`. resolveDeep and setDeep support dot-notation in persistFields (e.g. from: "response.token").
          // - Auto-populating `token` and `tokenResponse` ensures downstream workflow steps can access
          //   the auth token seamlessly without requiring fragile custom script overrides in step configs.
          // ─────────────────────────────────────────────────────────────────────────────
          // Helper for deep path lookup (e.g. 'response.token')
          const resolveDeep = (obj: any, path: string) =>
            path.split(".").reduce((acc, part) => (acc != null ? acc[part] : undefined), obj);

          // Helper for deep path setting (e.g. 'tokenResponse.response')
          const setDeep = (obj: any, path: string, value: any) => {
            const parts = path.split(".");
            let curr = obj;
            for (let i = 0; i < parts.length - 1; i++) {
              if (!curr[parts[i]]) curr[parts[i]] = {};
              curr = curr[parts[i]];
            }
            curr[parts[parts.length - 1]] = value;
          };

          // Manually process persistFields when skipping response mapping
          if (
            stepConfig?.persistFields &&
            Array.isArray(stepConfig.persistFields)
          ) {
            for (const field of stepConfig.persistFields) {
              if (typeof field === "object" && field.from && field.to) {
                let val = field.from.includes(".")
                  ? resolveDeep(transformedResponse, field.from)
                  : transformedResponse?.[field.from];

                if (field.regex && typeof val === "string") {
                  const match = val.match(new RegExp(field.regex, "i"));
                  if (match && match[1]) {
                    if (field.to.includes(".")) {
                      setDeep(transformedResponse, field.to, match[1]);
                    } else {
                      transformedResponse[field.to] = match[1];
                    }
                  }
                } else if (!field.regex && val !== undefined) {
                  if (field.to.includes(".")) {
                    setDeep(transformedResponse, field.to, val);
                  } else {
                    transformedResponse[field.to] = val;
                  }
                }
              } else if (typeof field === "string") {
                if (transformedResponse?.[field] === undefined && field === "tokenResponse") {
                  transformedResponse[field] = {
                    ...transformedResponse,
                    response: transformedResponse?.response,
                  };
                }
              }
            }
          }

          // If response has response.token, ensure both token and tokenResponse are readily available
          if (transformedResponse?.response?.token) {
            if (!transformedResponse.token) {
              transformedResponse.token = transformedResponse.response.token;
            }
            if (!transformedResponse.tokenResponse) {
              transformedResponse.tokenResponse = {
                status: transformedResponse.status,
                token: transformedResponse.response.token,
                response: transformedResponse.response,
              };
            }
          }
        } catch (e) {
          transformedResponse = response.body;
        }
      } else {
        // Step 9: Transform Response
        const {
          message: _staleMsg,
          errorMessage: _staleErrMsg,
          ErrorMessage: _staleCapErrMsg,
          ErrorText: _staleErrText,
          error: _staleErr,
          ...cleanContextData
        } = contextData || {};

        // WHY: Deep-clone stepInputContext so in-place response-transform mutations
        // (e.g., buildCanonicalGHIMembers and enrichHealthContext) do not corrupt
        // transformedRequest before thirdparty audit logging and step metadata return.
        const stepInputContext = this.deepCloneContext({
          ...cleanContextData,
          ...transformedRequest,
          ...(contextData?.confirmedSumInsured ? { confirmedSumInsured: contextData.confirmedSumInsured } : {}),
          ...(contextData?.covers ? { covers: contextData.covers } : {}),
        });

        transformedResponse = await this.fieldMappingService.transformResponse(
          mappingResponseBody,
          insurerRegistryId,
          apiOperation.apiCategoryId,
          apiOperation.responseSchemaId ?? "",
          workflowInstanceId,
          apiRegistryData?.gSubProductId,
          apiRegistryData?.gProductId,
          apiRegistryData?.variantId,
          stepConfig?.persistFields ?? [],
          stepInputContext,
        );
      }

      this.logger.debug(`Transformed response`, {
        responseKeys: Object.keys(response.body),
        transformedKeys: Object.keys(transformedResponse),
        variantId: apiRegistryData?.variantId,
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

      if (transformedResponse && typeof transformedResponse === "object") {
        const stepCodeUpper = String(workflowStep?.stepCode || "").toUpperCase();
        const isGenOrIssueStep = stepCodeUpper.includes("GEN") || stepCodeUpper.includes("ISSUE");
        const isUuid = (val: any) =>
          typeof val === "string" &&
          /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(val.trim());

        if (
          !isGenOrIssueStep &&
          (stepCodeUpper.includes("POLICY") ||
            stepCodeUpper.includes("DOCUMENT") ||
            stepCodeUpper.includes("DOWNLOAD") ||
            stepCodeUpper.includes("VERIFY"))
        ) {
          const ctxData = (workflowStepInstance as any)?.workflowInstance?.contextData || workFlowInPut?.contextData || workFlowInPut;
          const rawFallbackPolicyNo =
            (workFlowInPut?.policyNo && String(workFlowInPut.policyNo).trim()) ||
            (workFlowInPut?.policyNumber && String(workFlowInPut.policyNumber).trim()) ||
            (ctxData?.policyNo && String(ctxData.policyNo).trim()) ||
            (ctxData?.policyNumber && String(ctxData.policyNumber).trim()) ||
            (instanceKey &&
              !String(instanceKey).startsWith("PY") &&
              !String(instanceKey).startsWith("Q") &&
              !String(instanceKey).startsWith("PR")
              ? String(instanceKey)
              : undefined);

          const fallbackPolicyNo = isUuid(rawFallbackPolicyNo) ? undefined : rawFallbackPolicyNo;

          if (
            (!transformedResponse.policyNo || String(transformedResponse.policyNo).trim() === "") &&
            fallbackPolicyNo
          ) {
            transformedResponse.policyNo = fallbackPolicyNo;
          }

          const fallbackPolicyId =
            (workFlowInPut?.policyId && String(workFlowInPut.policyId).trim()) ||
            (ctxData?.policyId && String(ctxData.policyId).trim());

          if (
            (!transformedResponse.policyId || String(transformedResponse.policyId).trim() === "") &&
            fallbackPolicyId
          ) {
            transformedResponse.policyId = fallbackPolicyId;
          }
        }

        const errorText = transformedResponse?.ErrorText || transformedResponse?.ErrorMessage || transformedResponse?.errorMessage;
        if (errorText && typeof errorText === "string" && errorText.trim()) {
          transformedResponse.ErrorMessage = errorText.trim();
          transformedResponse.errorMessage = errorText.trim();
        }
      }

      let responseInstanceKey = transformedResponse?.instanceKey;
      if (!responseInstanceKey && stepConfig?.instanceKeyPath) {
        const parts = stepConfig.instanceKeyPath.split(".");
        let curr = transformedResponse;
        for (const p of parts) {
          if (curr == null) break;
          curr = curr[p];
        }
        if (curr && String(curr).trim() !== "") responseInstanceKey = String(curr);
      }

      if (responseInstanceKey && transformedResponse && typeof transformedResponse === "object") {
        responseInstanceKey = String(responseInstanceKey);
        transformedResponse.instanceKey = responseInstanceKey;
      }

      if (
        String(apiOperation?.operationCode || "").toUpperCase().includes("PRODUCT_SOURCING") ||
        String(workflowStep?.stepCode || "").toUpperCase().includes("PRODUCT_SOURCING")
      ) {
        if (!transformedResponse || typeof transformedResponse !== "object") {
          transformedResponse = {};
        }
        if (!transformedResponse.productSourcingResponse) {
          transformedResponse.productSourcingResponse = mappingResponseBody?.response ?? mappingResponseBody;
        }
        if (!transformedResponse.plans) {
          transformedResponse.plans = mappingResponseBody?.response?.plans ?? mappingResponseBody?.plans;
        }

        // ── Auto-cache dynamic plan addon rules to Redis for the finalized plans ──
        if (workflowInstanceId) {
          try {
            const rawPlans = transformedResponse.plans || mappingResponseBody?.response?.plans || mappingResponseBody?.plans || [];
            const plansList = Array.isArray(rawPlans) ? rawPlans : (rawPlans ? [rawPlans] : []);
            const dynamicSourcingData: Record<string, any> = {};

            for (const plan of plansList) {
              const planKey = String(plan?.gSubProductId || plan?.planId || plan?.productCode || apiRegistryData?.gSubProductId || "").trim();
              if (!planKey) continue;

              dynamicSourcingData[planKey] = dynamicSourcingData[planKey] || {};
              const planAddons = Array.isArray(plan?.addons) ? plan.addons : (Array.isArray(plan?.covers) ? plan.covers : []);

              for (const addon of planAddons) {
                const addonCode = String(addon?.addonCode ?? addon?.code ?? addon?.shortCode ?? "").trim();
                const gAddonId = String(addon?.gAddonId ?? addon?.addonId ?? "").trim();
                const isMandatory = addon?.isMandatory === true || addon?.mandatory === true || addon?.selectionType === "MANDATORY";
                const rule = {
                  mandatory: isMandatory,
                  selectionType: isMandatory ? "MANDATORY" : (addon?.selectionType || "OPTIONAL"),
                  premium: addon?.premium ?? null,
                  isAutoApplied: addon?.isAutoApplied ?? isMandatory,
                  defaultVariantId: addon?.defaultVariantId ?? addon?.variantId ?? null,
                };

                if (addonCode) dynamicSourcingData[planKey][addonCode] = rule;
                if (gAddonId) dynamicSourcingData[planKey][gAddonId] = rule;
              }
            }

            if (Object.keys(dynamicSourcingData).length > 0) {
              let mergedData = dynamicSourcingData;
              try {
                const existing = await this.redis.get(`quote:${workflowInstanceId}:subproducts`);
                if (existing) {
                  const parsed = JSON.parse(existing);
                  if (parsed && typeof parsed === "object") {
                    mergedData = { ...parsed, ...dynamicSourcingData };
                  }
                }
              } catch (_) {}

              await this.redis.set(
                `quote:${workflowInstanceId}:subproducts`,
                JSON.stringify(mergedData),
                3600
              );
              this.logger.log(`[Product Sourcing] Auto-cached dynamic addon rules to Redis for workflow: ${workflowInstanceId}`);
            }
          } catch (err) {
            this.logger.warn({ action: "CACHE_SOURCING_ADDONS_REDIS_FAILED", error: err.message });
          }
        }
      }

      const actualEndpointUrl =
        response.metadata?.url ||
        endpointToExecute?.endpointUrl ||
        apiEndpoint?.endpointUrl ||
        'UNKNOWN';

      await this.auditHelper
        .logThirdparty({
          partner: apiRegistryData?.name || apiRegistryData?.insurerName || apiRegistryData?.insurerRegistry?.name || 'UNKNOWN',
          partnerEndpoint: actualEndpointUrl,
          requestId: metadata?.requestId,
          correlationId: metadata?.correlationId || workflowInstanceId,
          referenceNumber: responseInstanceKey || instanceKey,
          sourceService: "orchestration-svc",
          method: apiEndpoint?.method || 'POST',
          statusCode: response.statusCode,
          status: response.statusCode >= 200 && response.statusCode < 300 ? 'COMPLETED' : 'FAILED',
          durationMs: Date.now() - startTime,
          requestPayload: typeof transformedRequest === 'object' ? JSON.stringify(transformedRequest) : String(transformedRequest),
          responsePayload: typeof response.body === 'object' ? JSON.stringify(response.body) : String(response.body),
          retryCount,
        })
        .catch((err) =>
          this.logger.error({ action: "THIRDPARTY_AUDIT_LOG_FAILED", error: err.message }),
        );

      // Temporary dev log for SBI APIs
      this.saveSbiDevLog({
        stepCode: workflowStep?.stepCode,
        operationCode: apiOperation?.operationCode,
        partner: apiRegistryData?.name || apiRegistryData?.insurerName || apiRegistryData?.insurerRegistry?.name,
        endpointUrl: actualEndpointUrl,
        method: apiEndpoint?.method || "POST",
        statusCode: response.statusCode,
        durationMs: Date.now() - startTime,
        requestPayload: transformedRequest,
        rawResponseBody: response.body,
        transformedResponse,
        isError: false,
      });

      return {
        success: true,
        outputData: transformedResponse,
        metadata: {
          transformedRequest,
          duration: Date.now() - startTime,
          retryCount,
          statusCode: response.statusCode,
          timestamp: new Date(),
        },
      };
    } catch (error) {
      // Temporary dev log for SBI API failures
      this.saveSbiDevLog({
        stepCode: workflowStep?.stepCode,
        operationCode: apiOperation?.operationCode,
        partner: apiRegistryData?.name || apiRegistryData?.insurerName || apiRegistryData?.insurerRegistry?.name,
        endpointUrl:
          error?.response?.config?.url ||
          error?.config?.url ||
          endpointToExecute?.endpointUrl ||
          apiEndpoint?.endpointUrl,
        method: apiEndpoint?.method || "POST",
        statusCode: error.response?.status || error.statusCode || 500,
        durationMs: Date.now() - startTime,
        requestPayload: transformedRequest,
        rawResponseBody: error.response?.data || error.body || error.message,
        errorMessage: error.message,
        isError: true,
      });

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

      let responsePayload;
      let requestPayloadStr;

      try {
        if (typeof transformedRequest === 'object') {
          requestPayloadStr = JSON.stringify(transformedRequest);
        } else if (transformedRequest !== undefined) {
          requestPayloadStr = String(transformedRequest);
        } else {
          requestPayloadStr = workFlowInPut ? JSON.stringify(workFlowInPut) : undefined;
        }

        if (error.response?.data) {
          responsePayload = typeof error.response.data === 'object' ? JSON.stringify(error.response.data) : String(error.response.data);
        } else if (error.body) {
          responsePayload = typeof error.body === 'object' ? JSON.stringify(error.body) : String(error.body);
        } else {
          responsePayload = error.message;
        }
      } catch (e) {
        responsePayload = "Could not parse response";
      }

      const actualErrorEndpointUrl =
        error?.response?.config?.url ||
        error?.config?.url ||
        endpointToExecute?.endpointUrl ||
        apiEndpoint?.endpointUrl ||
        'UNKNOWN';

      await this.auditHelper
        .logThirdparty({
          partner: apiRegistryData?.name || apiRegistryData?.insurerName || apiRegistryData?.insurerRegistry?.name || 'UNKNOWN',
          partnerEndpoint: actualErrorEndpointUrl,
          requestId: metadata?.requestId,
          correlationId: metadata?.correlationId || workflowInstanceId,
          referenceNumber: instanceKey,
          sourceService: "orchestration-svc",
          method: apiEndpoint?.method || 'POST',
          statusCode: error.response?.status || error.statusCode || 500,
          status: 'FAILED',
          durationMs: Date.now() - startTime,
          requestPayload: requestPayloadStr,
          responsePayload: responsePayload,
          errorMessage: error.message,
          retryCount,
        })
        .catch((err) =>
          this.logger.error({ action: "THIRDPARTY_AUDIT_LOG_FAILED", error: err.message }),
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

  // Changes made for Liberty: decode base64-json response wrapper when configured in apiOperation.encryptionLayers
  private decodeConfiguredResponseBody(body: any, encryptionLayers?: string): any {
    let responseConfig: any;
    try {
      const config = typeof encryptionLayers === "string"
        ? JSON.parse(encryptionLayers)
        : encryptionLayers;
      responseConfig = config?.response;
    } catch {
      return body;
    }
    if (responseConfig?.encoding !== "base64-json" || !responseConfig.payloadKey) return body;

    const parsedBody = typeof body === "string"
      ? (() => {
        try {
          return JSON.parse(body);
        } catch {
          return body;
        }
      })()
      : body;

    if (
      !parsedBody ||
      typeof parsedBody !== "object" ||
      typeof parsedBody[responseConfig.payloadKey] !== "string"
    ) {
      return parsedBody;
    }

    const encoded = parsedBody[responseConfig.payloadKey].trim();
    if (!encoded || !/^[A-Za-z0-9+/]+={0,2}$/.test(encoded) || encoded.length % 4 === 1) {
      return parsedBody;
    }

    try {
      const decoded = Buffer.from(encoded, "base64").toString("utf8");
      const decodedJson = JSON.parse(decoded);
      if (!decodedJson || typeof decodedJson !== "object" || Array.isArray(decodedJson)) {
        return parsedBody;
      }
      this.logger.debug("Decoded base64 JSON insurer response", {
        wrapperField: responseConfig.payloadKey,
        decodedKeys: Object.keys(decodedJson),
      });
      return decodedJson;
    } catch {
      return parsedBody;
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
      console.log("error.messageerror.message", error.message);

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
      // console.log('resultresultresult', result);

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
      console.log("i came inside errorrrrrrrrrrrrrrrrrrrrrrr", error);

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

  public async getMappedRequest(
    workflowStepInstance: WorkflowStepInstance,
    workflowStep: WorkflowStep,
    workFlowInPut: Record<string, any>,
    workflowInstanceId?: string,
  ): Promise<Record<string, any>> {
    this.logger.log(`Executing mapping logic for step: ${workflowStep.stepCode}`);

    const binding = await this.loadWorkflowBinding(workflowStep.id);
    const apiOperation: any = await this.loadApiOperationFromBinding(binding);
    const apiEndpoint = await this.loadApiEndpoint(apiOperation.apiEndpointId);

    let apiRegistryData: any;
    if (apiEndpoint.apiRegistryId) {
      apiRegistryData = await this.grpcValidation.verify(
        "api_engine",
        "GetApiRegistry",
        { id: apiEndpoint.apiRegistryId },
        "API registry",
        { returnData: true },
      );
    }

    const hasRequestSchema = !!apiOperation.requestSchemaId?.trim();
    let transformedRequest: Record<string, any>;

    if (!hasRequestSchema) {
      this.logger.debug("Skipping request transformation");
      transformedRequest = workFlowInPut;
    } else {
      transformedRequest = await this.fieldMappingService.transformRequest(
        workFlowInPut,
        apiOperation?.apiRegistry?.iRegistryId,
        apiOperation.apiCategoryId,
        apiOperation.requestSchemaId as string,
        workflowInstanceId as string,
        apiRegistryData?.gSubProductId,
        apiRegistryData?.gProductId,
        apiRegistryData?.variantId,
        apiOperation?.operationCode,
        workflowStep?.stepCode,
      );
    }

    return transformedRequest;
  }

  /** Deep-clones plain JSON/object graphs so response transforms cannot mutate request references. */
  private deepCloneContext<T>(value: T): T {
    if (value === null || typeof value !== "object") {
      return value;
    }
    if (value instanceof Date) {
      return new Date(value.getTime()) as unknown as T;
    }
    if (Array.isArray(value)) {
      return value.map((item) => this.deepCloneContext(item)) as unknown as T;
    }
    const copy: Record<string, any> = {};
    for (const [k, v] of Object.entries(value as Record<string, any>)) {
      copy[k] = this.deepCloneContext(v);
    }
    return copy as T;
  }

  /**
   * Temporary development file logger for SBI API requests/responses.
   * Updates `<cwd>/logs/sbi/sbi_api_log.json` keyed by step.
   */
  private saveSbiDevLog(entry: {
    stepCode?: string;
    operationCode?: string;
    partner?: string;
    endpointUrl?: string;
    method?: string;
    statusCode?: number;
    durationMs?: number;
    requestPayload?: any;
    rawResponseBody?: any;
    transformedResponse?: any;
    errorMessage?: string;
    isError: boolean;
  }): void {
    try {
      const candidates = [
        entry.stepCode,
        entry.operationCode,
        entry.partner,
        entry.endpointUrl,
      ]
        .filter(Boolean)
        .join(" ");
      if (!/(?:^|[^a-z])sbi|sbigeneral/i.test(candidates)) {
        return;
      }

      const logDir = path.resolve(process.cwd(), "logs", "sbi");
      fs.mkdirSync(logDir, { recursive: true });

      const stepLabel = entry.stepCode || entry.operationCode || "sbi_api_call";
      const isKycStep = /c?kyc/i.test(
        [entry.stepCode, entry.operationCode, entry.endpointUrl]
          .filter(Boolean)
          .join(" "),
      );
      const logFileName = isKycStep ? "sbi_kyc_log.json" : "sbi_api_log.json";
      const logFilePath = path.join(logDir, logFileName);

      let existing: Record<string, any> = {};
      if (fs.existsSync(logFilePath)) {
        try {
          const parsed = JSON.parse(fs.readFileSync(logFilePath, "utf8"));
          if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
            existing = parsed;
          }
        } catch (_) {}
      }

      existing[stepLabel] = {
        timestamp: new Date().toISOString(),
        ...entry,
      };

      fs.writeFileSync(logFilePath, JSON.stringify(existing, null, 2));
      this.logger.log(`[SBI DEV LOG SAVED] ${stepLabel} -> ${logFilePath}`);
    } catch (logErr) {
      this.logger.warn(`Failed to write SBI dev log: ${logErr?.message || logErr}`);
    }
  }
}
