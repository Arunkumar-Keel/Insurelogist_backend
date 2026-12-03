// D:\KEEL\Insurologist_Backend\apps\orchestration-svc\src\handlers\api-call-handler\http-client.service.ts

import { Injectable, Logger } from "@nestjs/common";
import {
  ApiEndpointConfig,
  ApiOperationConfig,
  HttpResponse,
  RetryPolicyConfig,
} from "./interfaces/types";
import { ResponseFactory } from "@app/shared";
import { CircuitBreaker } from "@app/shared";
import { DynamicGrpcValidationService } from "@app/shared/grpc/validation/dynamic-grpc-validation.service";
import { XMLParser, XMLBuilder } from "fast-xml-parser";
import { HybridAuthService } from "../../auth/hybrid-encryption/services/hybrid-auth.service";
import {
  KotakCkycConfig,
  buildKotakRequest,
  decryptKotakResponse,
  isKotakCkycAuth,
  isKotakInvalidToken,
  resolveKotakCkycConfig,
} from "./kotak-ckyc-crypto";
import { CryptoTransformService } from "@app/shared/data-transformers/crypto-transform.service";


@Injectable()
export class HttpClientService {
  private readonly logger = new Logger(HttpClientService.name);
  private circuitBreakers = new Map<string, CircuitBreaker>();
  private xmlParser: XMLParser;
  private xmlBuilder: XMLBuilder;

constructor(
  private readonly grpcValidation: DynamicGrpcValidationService,
  private readonly hybridAuthService: HybridAuthService,
  private readonly cryptoTransformService: CryptoTransformService,
) {
    // Initialize XML parser with optimized settings
    this.xmlParser = new XMLParser({
      ignoreAttributes: false,
      attributeNamePrefix: "@_",
      textNodeName: "#text",
      parseAttributeValue: true,
      parseTagValue: true,
      trimValues: true,
      removeNSPrefix: false,
      processEntities: true,
      htmlEntities: true,
      cdataPropName: "__cdata",
    });

    // Initialize XML builder for SOAP requests
    this.xmlBuilder = new XMLBuilder({
      ignoreAttributes: false,
      attributeNamePrefix: "@_",
      textNodeName: "#text",
      format: true,
      indentBy: "  ",
      suppressEmptyNode: true,
      cdataPropName: "__cdata",
    });
  }

  private normalizeAuthConfig(authConfig: any): Record<string, any> | null {
    if (!authConfig) return null;

    // If stored as JSON string (very common with Prisma Json)
    if (typeof authConfig === "string") {
      try {
        return JSON.parse(authConfig);
      } catch {
        ResponseFactory.validationError(
          [
            {
              code: "INVALID_AUTH_CONFIG",
              message: "Auth config is not valid JSON",
            },
          ],
          "Invalid authentication configuration",
        );
      }
    }

    // Prisma JsonValue / plain object
    if (typeof authConfig === "object") {
      return authConfig as Record<string, any>;
    }

    return null;
  }

  /**
   * cleanTemplate method - handles database-stored templates with various escape sequences
   */
  private cleanTemplate(template: string): string {
    if (!template) {
      ResponseFactory.validationError(
        [{ code: "INVALID_TEMPLATE", message: "Template is empty or null" }],
        "Invalid SOAP template configuration",
      );
    }

    let cleaned = template.trim();
    let iterations = 0;
    const maxIterations = 10;

    // Step 1: Remove quote wrapping
    while (iterations < maxIterations) {
      iterations++;

      if (cleaned.startsWith("<")) {
        // console.log(`Found XML after ${iterations} iterations`);
        break;
      }

      // Remove outer quotes
      if (
        (cleaned.startsWith('"') && cleaned.endsWith('"')) ||
        (cleaned.startsWith("'") && cleaned.endsWith("'"))
      ) {
        cleaned = cleaned.slice(1, -1);
      }

      // Unescape quotes only
      const beforeUnescape = cleaned;
      cleaned = cleaned.replace(/\\"/g, '"').replace(/\\'/g, "'");

      cleaned = cleaned.trim();

      if (cleaned === beforeUnescape) {
        break;
      }
    }

    cleaned = cleaned
      .split("\\n")
      .join("\n")
      .split("\\t")
      .join("\t")
      .split("\\r")
      .join("\r");

    cleaned = cleaned
      .replace(/\\ \n/g, "\n") // backslash + space + newline -> just newline
      .replace(/\\\n/g, "\n") // backslash + newline -> just newline
      .replace(/\\\t/g, "\t") // backslash + tab -> just tab
      .replace(/\\\r/g, "\r") // backslash + carriage return -> just carriage return
      .replace(/\\ /g, " "); // backslash + space -> just space

    cleaned = cleaned
      .split('\\"')
      .join('"')
      .split("\\'")
      .join("'")
      .split("\\\\")
      .join("\\");

    // Diagnostic: check for stray backslashes
    const backslashNewlinePattern = /\\\n/;
    const hasBackslashNewline = backslashNewlinePattern.test(cleaned);

    if (hasBackslashNewline) {
      console.warn("WARNING: Template still has backslashes before newlines");
    }

    return cleaned;
  }

  async executeRequest(
    endpoint: ApiEndpointConfig,
    operation: ApiOperationConfig,
    transformedData: Record<string, any>,
    retryPolicy?: RetryPolicyConfig,
    protocolName?: string,
    authTypeName?: string,
    contextData?: Record<string, any>,
  ): Promise<HttpResponse> {
    // Validate inputs
    this.validateRequestInputs(endpoint, operation, transformedData);

    const circuitBreaker = this.getOrCreateCircuitBreaker(endpoint.id);

    try {
      this.logger.debug(`Executing ${protocolName || "REST"} request`, {
        endpointId: endpoint.id,
        operationId: operation.id,
        url: endpoint.endpointUrl,
        protocol: protocolName,
      });

      return await circuitBreaker.execute(() =>
        this.makeRequest(
          endpoint,
          operation,
          transformedData,
          retryPolicy,
          protocolName,
          authTypeName,
          contextData,
        ),
      );
    } catch (error) {
      this.logger.error(`HTTP request failed`, {
        endpointId: endpoint.id,
        operationId: operation.id,
        error: error.message,
        stack: error.stack,
      });
      throw error;
    }
  }

  private validateRequestInputs(
    endpoint: ApiEndpointConfig,
    operation: ApiOperationConfig,
    data: Record<string, any>,
  ): void {
    if (!endpoint || !endpoint.id || !endpoint.endpointUrl) {
      ResponseFactory.validationError(
        [
          {
            code: "INVALID_ENDPOINT",
            message: "Invalid API endpoint configuration",
          },
        ],
        "Invalid endpoint configuration",
      );
    }

    if (!operation || !operation.id) {
      ResponseFactory.validationError(
        [
          {
            code: "INVALID_OPERATION",
            message: "Invalid API operation configuration",
          },
        ],
        "Invalid operation configuration",
      );
    }

    if (!data || typeof data !== "object") {
      ResponseFactory.validationError(
        [
          {
            code: "INVALID_REQUEST_DATA",
            message: "Request data must be a valid object",
          },
        ],
        "Invalid request data",
      );
    }
  }

  private async makeRequest(
    endpoint: ApiEndpointConfig,
    operation: ApiOperationConfig,
    data: Record<string, any>,
    retryPolicy?: RetryPolicyConfig,
    protocolName?: string,
    authTypeName?: string,
    contextData?: Record<string, any>,
  ): Promise<HttpResponse> {
    const protocol = (protocolName || "rest").toLowerCase();
    //  NEW: detect XML request

    switch (protocol) {
      case "rest":
        return this.executeRestRequest(
          endpoint,
          operation,
          data,
          retryPolicy,
          authTypeName,
          contextData,
        );
      case "soap":
        return this.executeSoapRequest(
          endpoint,
          operation,
          data,
          retryPolicy,
          authTypeName,
        );
      case "graphql":
        return this.executeGraphqlRequest(
          endpoint,
          operation,
          data,
          retryPolicy,
          authTypeName,
        );
      case "rest_xml":
        return this.executeXmlRequest(
          endpoint,
          operation,
          data,
          retryPolicy,
          authTypeName,
          contextData,
        );
      default:
        ResponseFactory.badRequest(`Unsupported protocol: ${protocol}`);
    }
  }
  private async executeXmlRequest(
    endpoint: ApiEndpointConfig,
    operation: ApiOperationConfig,
    data: Record<string, any>,
    retryPolicy?: RetryPolicyConfig,
    authTypeName?: string,
    contextData?: Record<string, any>,
  ): Promise<HttpResponse> {
    const axios = require("axios");
    const startTime = Date.now();

    // ── [2] URL ────────────────────────────────────────────────────────────
    const url = this.buildUrl(
      endpoint.endpointUrl,
      operation.pathTemplate,
      data,
      contextData,
    );

    // ── [3] HTTP METHOD ────────────────────────────────────────────────────
    const method = (
      await this.resolveKeyValueName(operation.httpMethodId || "POST")
    ).toUpperCase();
    console.log("[XML REQUEST] ── METHOD :", method);

    const validMethods = ["GET", "POST", "PUT", "PATCH", "DELETE"];
    if (!validMethods.includes(method)) {
      console.error("[XML REQUEST] Invalid HTTP method:", method);
      ResponseFactory.badRequest(`Invalid HTTP method: ${method}`);
    }

    // ── [4] HEADERS ────────────────────────────────────────────────────────
    const baseHeaders = await this.buildHeaders(endpoint, operation);
    const headers: Record<string, string> = {
      ...baseHeaders,
      "Content-Type": "text/xml;charset=UTF-8",
      Accept: "text/xml, application/xml, */*",
    };

    // ── [5] XML BODY CONSTRUCTION ──────────────────────────────────────────
    console.log("[XML REQUEST] ── XML BODY CONSTRUCTION");
    let xmlBody: string;

    if (operation.reqTemplate) {
      console.log("  strategy      : using reqTemplate");
      console.log("  template type :", typeof operation.reqTemplate);
      console.log(
        "  template preview (first 300):",
        typeof operation.reqTemplate === "string"
          ? operation.reqTemplate.substring(0, 300)
          : JSON.stringify(operation.reqTemplate).substring(0, 300),
      );

      try {
        xmlBody = this.buildSoapEnvelopeFromTemplate(
          operation.reqTemplate,
          data,
        );
        console.log("  template build: SUCCESS");
      } catch (templateErr) {
        console.error("  template build: FAILED", templateErr.message);
        throw templateErr;
      }
    } else {
      const rootElement = operation.soapAction?.trim() || null;
      console.log("  strategy      : auto-build from data");
      console.log("  rootElement   :", rootElement);

      try {
        const innerXml = this.buildXmlContentFromData(data, rootElement);
        xmlBody = `<?xml version="1.0" encoding="UTF-8"?>\n${innerXml}`;
        console.log("  auto-build    : SUCCESS");
      } catch (buildErr) {
        console.error("  auto-build    : FAILED", buildErr.message);
        throw buildErr;
      }
    }

    console.log("[XML REQUEST] ── FINAL XML BODY");
    console.log("  xmlBody length:", xmlBody.length);
    console.log("  starts with <? :", xmlBody.trimStart().startsWith("<?"));
    console.log("  starts with <  :", xmlBody.trimStart().startsWith("<"));
    console.log("  xmlBody (full) :\n", xmlBody);
    // ── [6] AXIOS CONFIG ───────────────────────────────────────────────────
    // Per-attempt timeout is intentionally capped at 15s so that up to 3 retries
    // fit within the gRPC deadline budget (120s).
    const perAttemptTimeoutMs = endpoint.timeoutMs || 15_000;
    if (!endpoint.timeoutMs) {
      this.logger.warn(
        `[XML REQUEST] No timeoutMs on endpoint ${endpoint.id} — defaulting to ${perAttemptTimeoutMs}ms per attempt`,
      );
    }
    const axiosConfig: any = {
      method,
      url,
      headers,
      timeout: perAttemptTimeoutMs,
      validateStatus: () => true,
    };

    if (["POST", "PUT", "PATCH"].includes(method)) {
      axiosConfig.data = xmlBody;
    } else if (method === "GET") {
      // Changes made for Liberty: avoid attaching empty GET params object
      if (data && typeof data === "object" && Object.keys(data).length > 0) {
        axiosConfig.params = data;
      }
    }

    // ── [7] RETRY LOOP ─────────────────────────────────────────────────────
    let lastError: any;
    const maxRetries = retryPolicy?.maxRetries ?? 3;
    let retryCount = 0;

    for (let attempt = 0; attempt <= maxRetries; attempt++) {
      try {
        const response = await axios(axiosConfig);
        let body: any = response.data;

        if (typeof body === "string") {
          const trimmed = body.trim();

          if (trimmed.startsWith("<")) {
            try {
              const rawParsed = this.xmlParser.parse(trimmed);

              const cleaned = this.cleanParsedXml(rawParsed);

              body = this.parseInnerXmlStrings(cleaned);
            } catch (parseError) {
              console.error("  parse result  : FAILED");
              console.error("  parseError    :", parseError.message);
              console.error("  returning _rawXml fallback");
              body = { _rawXml: trimmed };
            }
          } else {
            try {
              body = this.parseHybridResponse(trimmed);
            } catch (hybridErr) {
              console.warn(
                "  hybrid parse failed, returning raw string:",
                hybridErr.message,
              );
              body = trimmed;
            }
          }
        }

        // ── [10] FINAL RETURN ──────────────────────────────────────────────
        const duration = Date.now() - startTime;

        return {
          statusCode: response.status,
          headers: response.headers ?? {},
          body: body ?? {},
          duration,
          retryCount,
          metadata: {
            inputDataKeys: Object.keys(data),
            protocol: "rest_xml",
          },
        };
      } catch (error) {
        lastError = error;
        retryCount = attempt;

        if (attempt < maxRetries && this.isRetryableError(error)) {
          const delay = this.calculateBackoff(attempt, retryPolicy);
          console.warn(
            `[XML REQUEST]    retrying in ${delay}ms (attempt ${attempt + 1}/${maxRetries})`,
          );
          await this.sleep(delay);
          continue;
        }

        console.error(
          "[XML REQUEST] ── ALL RETRIES EXHAUSTED or non-retryable error",
        );
        break;
      }
    }

    this.handleRequestError(lastError, retryCount);
  }

  // private async executeRestRequest(
  //   endpoint: ApiEndpointConfig,
  //   operation: ApiOperationConfig,
  //   data: Record<string, any>,
  //   retryPolicy?: RetryPolicyConfig,
  //   authTypeName?: string,
  // ): Promise<HttpResponse> {
  //   const axios = require("axios");
  //   const startTime = Date.now();

  //   const url = this.buildUrl(
  //     endpoint.endpointUrl,
  //     operation.pathTemplate,
  //     data,
  //   );
  //   // const headers = this.buildHeaders(endpoint, operation, authTypeName);
  //   const method = (
  //     await this.resolveKeyValueName(operation.httpMethodId || "POST")
  //   ).toUpperCase();

  //   // Validate HTTP method
  //   const validMethods = ["GET", "POST", "PUT", "PATCH", "DELETE"];
  //   if (!validMethods.includes(method)) {
  //     ResponseFactory.badRequest(`Invalid HTTP method: ${method}`);
  //   }

  //   // ═══════════════════════════════════════════════════════════════
  //   // HYBRID AUTH HANDLING
  //   // ═══════════════════════════════════════════════════════════════
  //   const authType = (authTypeName || "").toLowerCase();
  //   const isHybridAuth = authType === "RSA_AES_HYBRID";

  //   let headers: Record<string, string>;
  //   let requestBody: any;

  //   if (isHybridAuth) {
  //     this.logger.debug("Using RSA/AES hybrid authentication", {
  //       url,
  //       method,
  //       authConfigId: endpoint.authConfig?.authConfigId
  //     });

  //     try {
  //       // Get authConfigId from endpoint
  //       const authConfigId: any = endpoint.authConfig?.authConfigId
  //       if (!authConfigId) {
  //         ResponseFactory.validationError(
  //           [{ code: "AUTH_CONFIG_MISSING", message: "Auth config ID is required for hybrid auth" }],
  //           "Invalid authentication configuration"
  //         );
  //       }

  //       // Encrypt request using HybridAuthService
  //       const { headers: authHeaders, encryptedPayload } =
  //         await this.hybridAuthService.getAuthHeaders(authConfigId, data);

  //       // Use encrypted headers and payload
  //       headers = {
  //         ...authHeaders,
  //         "Content-Type": "application/json",
  //       };

  //       requestBody = {
  //         requestData: {
  //           encryptedData: encryptedPayload,
  //         },
  //       };

  //       this.logger.debug("Request encrypted successfully", {
  //         headerCount: Object.keys(headers).length,
  //         hasEncryptedPayload: !!encryptedPayload,
  //       });
  //     } catch (error) {
  //       this.logger.error("Failed to encrypt request", {
  //         error: error.message,
  //         stack: error.stack,
  //       });
  //       throw ResponseFactory.internalError(
  //         `Failed to encrypt request: ${error.message}`,
  //       );
  //     }
  //   } else {
  //     // Standard authentication (Bearer, Basic, API Key, etc.)
  //     headers = await this.buildHeaders(endpoint, operation);
  //     requestBody = data;
  //   }

  //   // ═══════════════════════════════════════════════════════════════

  //   const config: any = {
  //     method,
  //     url,
  //     headers,
  //     timeout: endpoint.timeoutMs || 30000,
  //     validateStatus: () => true,
  //   };

  //   // Set request body or query params based on method
  //   if (["POST", "PUT", "PATCH"].includes(method)) {
  //     config.data = data;
  //   } else if (method === "GET") {
  //     config.params = data;
  //   }

  //   let lastError: any;
  //   const maxRetries = retryPolicy?.maxRetries || 3;
  //   let retryCount = 0;

  //   for (let attempt = 0; attempt <= maxRetries; attempt++) {
  //     try {
  //       this.logger.debug(
  //         `Making REST request (attempt ${attempt + 1}/${maxRetries + 1})`,
  //         {
  //           method,
  //           url,
  //           hasData: !!config.data,
  //           hasParams: !!config.params,
  //         },
  //       );

  //       const response = await axios(config);

  //       // ✅ Handle 401 — clear cache and retry once with fresh token
  //       if (response.status === 401) {
  //         this.logger.warn("Received 401 — clearing token cache and retrying", {
  //           url,
  //           attempt: attempt + 1,
  //         });

  //         for (const key of this.tokenCache.keys()) {
  //           if (key.startsWith(endpoint.id)) {
  //             this.tokenCache.delete(key);
  //           }
  //         }

  //         const freshHeaders = await this.buildHeaders(endpoint, operation);
  //         config.headers = freshHeaders;

  //         const retryResponse = await axios(config);

  //         if (retryResponse.status === 401) {
  //           throw new Error(
  //             retryResponse.data?.description ??
  //             retryResponse.data?.message ??
  //             "Authentication failed after token refresh"
  //           );
  //         }

  //         return {
  //           statusCode: retryResponse.status,
  //           headers: retryResponse.headers || {},
  //           body: retryResponse.data || {},
  //           duration: Date.now() - startTime,
  //           retryCount: retryCount + 1,
  //           metadata: {
  //             inputDataKeys: Object.keys(data),
  //           },
  //         };
  //       }

  //       // ✅ Handle Chola-style 200 with error code in body
  //       if (response.data?.code === "900901") {
  //         throw new Error(
  //           response.data?.description ??
  //           response.data?.message ??
  //           "Invalid credentials"
  //         );
  //       }

  //       this.logger.debug(`REST request completed`, {
  //         statusCode: response.status,
  //         duration: Date.now() - startTime,
  //         attempt: attempt + 1,
  //       });

  //       // Validate response structure
  //       if (!response || response.status === undefined) {
  //         throw new Error("Invalid response structure from API");
  //       }

  //       let bodyData = response.data;
  //       if (typeof bodyData === 'string') {
  //         try {
  //           bodyData = this.parseHybridResponse(bodyData);
  //         } catch (e) {
  //           this.logger.error("Error parsing hybrid response", { error: e.message });
  //         }
  //       }

  //       return {
  //         statusCode: response.status,
  //         headers: response.headers || {},
  //         body: bodyData || {},
  //         duration: Date.now() - startTime,
  //         retryCount,
  //         metadata: {
  //           inputDataKeys: Object.keys(data),
  //         },
  //       };

  //     } catch (error) {
  //       lastError = error;
  //       retryCount = attempt;

  //       if (attempt < maxRetries && this.isRetryableError(error)) {
  //         const delay = this.calculateBackoff(attempt, retryPolicy);
  //         this.logger.warn(`Request failed, retrying in ${delay}ms`, {
  //           attempt: attempt + 1,
  //           maxRetries,
  //           error: error.message,
  //         });
  //         await this.sleep(delay);
  //         continue;
  //       }
  //       break;
  //     }
  //   }

  //   this.handleRequestError(lastError, retryCount);
  // }
  // private async executeRestRequest(
  //   endpoint: ApiEndpointConfig,
  //   operation: ApiOperationConfig,
  //   data: Record<string, any>,
  //   retryPolicy?: RetryPolicyConfig,
  //   authTypeName?: string,
  // ): Promise<HttpResponse> {
  //   const axios = require("axios");
  //   const startTime = Date.now();

  //   const url = this.buildUrl(
  //     endpoint.endpointUrl,
  //     operation.pathTemplate,
  //     data,
  //   );

  //   const method = (
  //     await this.resolveKeyValueName(operation.httpMethodId || "POST")
  //   ).toUpperCase();

  //   // Validate HTTP method
  //   const validMethods = ["GET", "POST", "PUT", "PATCH", "DELETE"];
  //   if (!validMethods.includes(method)) {
  //     ResponseFactory.badRequest(`Invalid HTTP method: ${method}`);
  //   }

  //   // ═══════════════════════════════════════════════════════════════
  //   // CHECK AUTH CONFIGURATION ONCE — used throughout this method
  //   // ═══════════════════════════════════════════════════════════════
  //   const authConfig = this.normalizeAuthConfig(endpoint.authConfig);
  //   const tokenSource = authConfig?.tokenSource?.toUpperCase();
  //   const hasAuth = !!(tokenSource && tokenSource !== 'NONE');

  //   // ═══════════════════════════════════════════════════════════════
  //   // HYBRID AUTH HANDLING
  //   // ═══════════════════════════════════════════════════════════════
  //   const authType = (authTypeName || "").toLowerCase();
  //   const isHybridAuth = authType === "RSA_AES_HYBRID";

  //   let headers: Record<string, string>;
  //   let requestBody: any;

  //   if (isHybridAuth) {
  //     this.logger.debug("Using RSA/AES hybrid authentication", {
  //       url,
  //       method,
  //       authConfigId: endpoint.authConfig?.authConfigId
  //     });

  //     try {
  //       const authConfigId: any = endpoint.authConfig?.authConfigId;
  //       if (!authConfigId) {
  //         ResponseFactory.validationError(
  //           [{ code: "AUTH_CONFIG_MISSING", message: "Auth config ID is required for hybrid auth" }],
  //           "Invalid authentication configuration"
  //         );
  //       }

  //       const { headers: authHeaders, encryptedPayload } =
  //         await this.hybridAuthService.getAuthHeaders(authConfigId, data);

  //       headers = {
  //         ...authHeaders,
  //         "Content-Type": "application/json",
  //       };

  //       requestBody = {
  //         requestData: {
  //           encryptedData: encryptedPayload,
  //         },
  //       };

  //       this.logger.debug("Request encrypted successfully", {
  //         headerCount: Object.keys(headers).length,
  //         hasEncryptedPayload: !!encryptedPayload,
  //       });
  //     } catch (error) {
  //       this.logger.error("Failed to encrypt request", {
  //         error: error.message,
  //         stack: error.stack,
  //       });
  //       throw ResponseFactory.internalError(
  //         `Failed to encrypt request: ${error.message}`,
  //       );
  //     }
  //   } else {
  //     headers = await this.buildHeaders(endpoint, operation);
  //     requestBody = data;
  //   }

  //   // ═══════════════════════════════════════════════════════════════

  //   const config: any = {
  //     method,
  //     url,
  //     headers,
  //     timeout: endpoint.timeoutMs || 30000,
  //     validateStatus: () => true,
  //   };

  //   // Set request body or query params based on method
  //   if (["POST", "PUT", "PATCH"].includes(method)) {
  //     config.data = data;
  //   } else if (method === "GET") {
  //     config.params = data;
  //   }

  //   let lastError: any;
  //   const maxRetries = retryPolicy?.maxRetries || 3;
  //   let retryCount = 0;

  //   for (let attempt = 0; attempt <= maxRetries; attempt++) {
  //     try {
  //       this.logger.debug(
  //         `Making REST request (attempt ${attempt + 1}/${maxRetries + 1})`,
  //         {
  //           method,
  //           url,
  //           hasData: !!config.data,
  //           hasParams: !!config.params,
  //           hasAuth,
  //         },
  //       );

  //       const response = await axios(config);
  // if (
  //   response.status === 200 &&
  //   response.data?.MessageResult?.Result === "Failure" &&
  //   response.data?.MessageResult?.ErrorMessage === "Invalid Request" &&
  //   attempt < maxRetries
  // ) {
  //   const delay = this.calculateBackoff(attempt, retryPolicy);
  //   this.logger.warn(`Shriram returned Invalid Request — retrying in ${delay}ms`, {
  //     attempt: attempt + 1,
  //     maxRetries,
  //     operationCode: operation.operationCode,
  //   });
  //   await this.sleep(delay);
  //   continue;
  // }
  //       // ✅ Handle 401 — only retry if auth is configured
  //       if (response.status === 401) {
  //         if (!hasAuth) {
  //           // No auth configured — return 401 response as-is, don't retry
  //           this.logger.warn("Received 401 but no auth configured — returning response as-is", {
  //             url,
  //             operationCode: operation.operationCode,
  //           });

  //           let bodyData = response.data;
  //           if (typeof bodyData === 'string') {
  //             try {
  //               bodyData = this.parseHybridResponse(bodyData);
  //             } catch (e) {
  //               this.logger.error("Error parsing hybrid response", { error: e.message });
  //             }
  //           }

  //           return {
  //             statusCode: response.status,
  //             headers: response.headers || {},
  //             body: bodyData || {},
  //             duration: Date.now() - startTime,
  //             retryCount,
  //             metadata: {
  //               inputDataKeys: Object.keys(data),
  //             },
  //           };
  //         }

  //         // Has auth — clear cache and retry with fresh token
  //         this.logger.warn("Received 401 — clearing token cache and retrying", {
  //           url,
  //           attempt: attempt + 1,
  //         });

  //         for (const key of this.tokenCache.keys()) {
  //           if (key.startsWith(endpoint.id)) {
  //             this.tokenCache.delete(key);
  //           }
  //         }

  //         const freshHeaders = await this.buildHeaders(endpoint, operation);
  //         config.headers = freshHeaders;

  //         const retryResponse = await axios(config);

  //         if (retryResponse.status === 401) {
  //           throw new Error(
  //             retryResponse.data?.description ??
  //             retryResponse.data?.message ??
  //             "Authentication failed after token refresh"
  //           );
  //         }

  //         return {
  //           statusCode: retryResponse.status,
  //           headers: retryResponse.headers || {},
  //           body: retryResponse.data || {},
  //           duration: Date.now() - startTime,
  //           retryCount: retryCount + 1,
  //           metadata: {
  //             inputDataKeys: Object.keys(data),
  //           },
  //         };
  //       }

  //       // ✅ Handle Chola-style 200 with error code in body
  //       if (response.data?.code === "900901") {
  //         throw new Error(
  //           response.data?.description ??
  //           response.data?.message ??
  //           "Invalid credentials"
  //         );
  //       }

  //       this.logger.debug(`REST request completed`, {
  //         statusCode: response.status,
  //         duration: Date.now() - startTime,
  //         attempt: attempt + 1,
  //       });

  //       // Validate response structure
  //       if (!response || response.status === undefined) {
  //         throw new Error("Invalid response structure from API");
  //       }

  //       let bodyData = response.data;
  //       if (typeof bodyData === 'string') {
  //         try {
  //           bodyData = this.parseHybridResponse(bodyData);
  //         } catch (e) {
  //           this.logger.error("Error parsing hybrid response", { error: e.message });
  //         }
  //       }

  //       return {
  //         statusCode: response.status,
  //         headers: response.headers || {},
  //         body: bodyData || {},
  //         duration: Date.now() - startTime,
  //         retryCount,
  //         metadata: {
  //           inputDataKeys: Object.keys(data),
  //         },
  //       };

  //     } catch (error) {
  //       lastError = error;
  //       retryCount = attempt;

  //       if (attempt < maxRetries && this.isRetryableError(error)) {
  //         const delay = this.calculateBackoff(attempt, retryPolicy);
  //         this.logger.warn(`Request failed, retrying in ${delay}ms`, {
  //           attempt: attempt + 1,
  //           maxRetries,
  //           error: error.message,
  //         });
  //         await this.sleep(delay);
  //         continue;
  //       }
  //       break;
  //     }
  //   }

  //   this.handleRequestError(lastError, retryCount);
  // }
  private async executeRestRequest(
    endpoint: ApiEndpointConfig,
    operation: ApiOperationConfig,
    data: Record<string, any>,
    retryPolicy?: RetryPolicyConfig,
    authTypeName?: string,
    contextData?: Record<string, any>,
  ): Promise<HttpResponse> {
    const axios = require("axios");
    const startTime = Date.now();

    const url = this.buildUrl(
      endpoint.endpointUrl,
      operation.pathTemplate,
      data,
      contextData,
    );
    const method = (
      await this.resolveKeyValueName(operation.httpMethodId || "POST")
    ).toUpperCase();

    const validMethods = ["GET", "POST", "PUT", "PATCH", "DELETE"];
    if (!validMethods.includes(method)) {
      ResponseFactory.badRequest(`Invalid HTTP method: ${method}`);
    }

    // ═══════════════════════════════════════════════════════════════
    // CHECK AUTH CONFIGURATION ONCE
    // ═══════════════════════════════════════════════════════════════
    const authConfig = this.normalizeAuthConfig(endpoint.authConfig);
    const tokenSource = authConfig?.tokenSource?.toUpperCase();
    const hasAuth = !!(tokenSource && tokenSource !== "NONE");
    const hasStaticAuthorization = this.hasStaticAuthorization(operation);

    // ═══════════════════════════════════════════════════════════════
    // HYBRID AUTH HANDLING
    // ═══════════════════════════════════════════════════════════════
    const authType = (authTypeName || "").toLowerCase();
    const isHybridAuth = authType === "rsa_aes_hybrid";
    // Zurich Kotak CKYC (isolated): only true when endpoint auth type = KOTAK_CKYC_AES
    const isKotakCkyc = isKotakCkycAuth(authTypeName);
    let kotakCfg: KotakCkycConfig | undefined;

    let headers: Record<string, string>;
    let requestBody: any;

    if (isKotakCkyc) {
      try {
        kotakCfg = resolveKotakCkycConfig(
          this.normalizeAuthConfig(endpoint.authConfig),
        );
        const built = await buildKotakRequest(data, kotakCfg);
        headers = {
          ...(await this.buildHeaders(endpoint, operation)),
          "Content-Type": "application/json",
          Authorization: built.authorization,
        };
        requestBody = built.body;
        this.logger.debug("Kotak CKYC request prepared", {
          url,
          encryptedBody: kotakCfg.encryptBody,
        });
      } catch (error) {
        this.logger.error("Failed to prepare Kotak CKYC request", {
          error: error.message,
        });
        throw ResponseFactory.internalError(
          `Failed to prepare Kotak CKYC request: ${error.message}`,
        );
      }
    } else if (isHybridAuth) {
      this.logger.debug("Using RSA/AES hybrid authentication", {
        url,
        method,
        authConfigId: endpoint.authConfig?.authConfigId,
      });

      try {
        const normalizedAuthConfig = this.normalizeAuthConfig(
          endpoint.authConfig,
        );

        const authConfigId = normalizedAuthConfig?.authConfigId;

        if (!authConfigId) {
          ResponseFactory.validationError(
            [
              {
                code: "AUTH_CONFIG_MISSING",
                message: "Auth config ID is required for hybrid auth",
              },
            ],
            "Invalid authentication configuration",
          );
        }

        // WHY: Execute hybrid auth resolution (supporting both standard RSA+AES and declarative packaging)
        // and merge with dynamic endpoint headers
        const authResult: any =
          await this.hybridAuthService.getAuthHeaders(authConfigId, data);

        const baseHeaders = await this.buildHeaders(
          endpoint,
          operation,
          contextData,
          data,
        );

        headers = {
          ...baseHeaders,
          ...authResult.headers,
        };

        // Galaxy API Gateway rejects custom User-Agent headers (e.g. PostmanRuntime) with 401/CBOSRES-403
        if (
          (url.includes("galaxy") ||
            url.includes("cbosgx") ||
            Boolean(authResult.headers?.["GH-CLIENT-CONTEXT"])) &&
          !authResult.headers?.["User-Agent"]
        ) {
          delete headers["User-Agent"];
        }

        // WHY: Allow DeclarativeHybridEngine to package requestBody (e.g. Care payload wrapping)
        // or default to standard requestData.encryptedData
        requestBody = authResult.requestBody ?? {
          requestData: {
            encryptedData: authResult.encryptedPayload,
          },
        };

        this.logger.debug("Request encrypted successfully", {
          headerCount: Object.keys(headers).length,
          hasEncryptedPayload: !!(authResult.encryptedPayload || authResult.requestBody),
        });
      } catch (error) {
        this.logger.error("Failed to encrypt request", {
          error: error.message,
          stack: error.stack,
        });
        throw ResponseFactory.internalError(
          `Failed to encrypt request: ${error.message}`,
        );
      }
    } else if (operation.requiresEncryption === true) {
      try {
        const plainText = JSON.stringify(data);
        const encryptionConfig = this.getEncryptionConfig(operation.encryptionLayers);
        const requestConfig = encryptionConfig.request;
        let encoded: string;

        if (requestConfig.encoding === "base64" && !requestConfig.algorithm) {
          encoded = Buffer.from(plainText, "utf8").toString("base64");
        } else {
          const crypto = require("crypto");
          const algorithm = (
            requestConfig.algorithm ||
            requestConfig.encoding ||
            "aes-256-gcm"
          ).toLowerCase();

          // Changes made for Liberty: support declarative encryption key/iv config while preserving default AES-GCM fallback
          const secretKey =
            (requestConfig.keyEnv ? process.env[requestConfig.keyEnv] : undefined) ||
            requestConfig.key ||
            process.env.COMMON_ENCRYPTION_KEY ||
            "CQuYCxIVNyTOt487084UPBMxhS0XxRE4";

          const iv =
            (requestConfig.ivEnv ? process.env[requestConfig.ivEnv] : undefined) ||
            requestConfig.iv ||
            process.env.COMMON_ENCRYPTION_IV ||
            "w6tmvKzUj6Rg";

          if (algorithm.includes("cbc")) {
            const { keyBuffer, ivBuffer } = this.getKeyAndIvBuffers(
              secretKey,
              iv,
              algorithm,
            );
            const cipher = crypto.createCipheriv(algorithm, keyBuffer, ivBuffer);
            let enc = cipher.update(plainText, "utf8", "base64");
            enc += cipher.final("base64");
            encoded = enc;
          } else {
            const keyBuffer = Buffer.from(secretKey, "utf-8");
            const ivBuffer = Buffer.from(iv, "utf-8");
            const cipher = crypto.createCipheriv(
              algorithm.includes("gcm") ? algorithm : "aes-256-gcm",
              keyBuffer,
              ivBuffer,
            );
            const encrypted = Buffer.concat([
              cipher.update(plainText, "utf8"),
              cipher.final(),
            ]);
            const authTag = cipher.getAuthTag();
            encoded = Buffer.concat([encrypted, authTag]).toString("base64");
          }
        }

        headers = await this.buildHeaders(endpoint, operation, contextData, data);
        requestBody = { [requestConfig.payloadKey]: encoded };

        this.logger.debug(`Request encoded using configured payload key: ${requestConfig.payloadKey}`);
      } catch (error) {
        this.logger.error("Failed to encrypt request using common config", {
          error: error.message,
        });
        throw ResponseFactory.internalError(
          `Failed to encrypt request: ${error.message}`,
        );
      }
    } else {
      headers = await this.buildHeaders(endpoint, operation, contextData, data);
      if (operation.reqTemplate) {
        let templateStr =
          typeof operation.reqTemplate === "string"
            ? operation.reqTemplate
            : JSON.stringify(operation.reqTemplate);

        if (templateStr.includes("{{") && (contextData || data)) {
          const mergedContext = { ...data, ...contextData };
          const resolvePath = (obj: any, path: string) => {
            return path.split(".").reduce((acc, part) => (acc != null ? acc[part] : undefined), obj);
          };
          templateStr = templateStr.replace(/\{\{\s*([\w\.\-]+)\s*\}\}/g, (match, expr) => {
            const val = resolvePath(mergedContext, expr);
            return val !== undefined && val !== null ? String(val) : match;
          });
        }

        try {
          requestBody = JSON.parse(templateStr);
        } catch {
          requestBody = templateStr;
        }
      } else {
        requestBody = data;
      }
    }

    // ═══════════════════════════════════════════════════════════════

    // Per-attempt timeout is intentionally capped at 15s so that up to 3 retries
    // fit within the gRPC deadline budget (120s).
    const perAttemptTimeoutMs = endpoint.timeoutMs || 15_000;
    if (!endpoint.timeoutMs) {
      this.logger.warn(
        `[REST REQUEST] No timeoutMs on endpoint ${endpoint.id} — defaulting to ${perAttemptTimeoutMs}ms per attempt`,
      );
    }
    // Changes made for Liberty: allow per-endpoint insecureHTTPParser via operationsConfig
    const endpointOps = this.getEndpointOperationsConfig(endpoint);
    const config: any = {
      method,
      url,
      headers,
      timeout: perAttemptTimeoutMs,
      validateStatus: () => true,
      ...(endpointOps.insecureHTTPParser === true
        ? { insecureHTTPParser: true }
        : {}),
      ...(endpointOps.responseType
        ? { responseType: endpointOps.responseType }
        : {}),
    };

    if (["POST", "PUT", "PATCH"].includes(method)) {
      const contentType =
        config.headers["Content-Type"] || config.headers["content-type"] || "";
      if (contentType.includes("multipart/form-data")) {
        const FormData = require("form-data");
        const formData = new FormData();
        const payloadData = requestBody;

        for (const [key, value] of Object.entries(payloadData)) {
          if (value && typeof value === "object" && (value as any).fileBase64) {
            const fileData = value as any;
            const buffer = Buffer.from(fileData.fileBase64, "base64");
            formData.append(key, buffer, {
              filename: fileData.fileName || "upload.bin",
              contentType: fileData.fileMimeType || "application/octet-stream",
            });
          } else {
            formData.append(
              key,
              typeof value === "object" ? JSON.stringify(value) : String(value),
            );
          }
        }
        config.data = formData;
        delete config.headers["Content-Type"];
        delete config.headers["content-type"];
        Object.assign(config.headers, formData.getHeaders());
        // Changes made for Liberty: serialize x-www-form-urlencoded request payloads using qs
      } else if (contentType.includes("application/x-www-form-urlencoded")) {
        const qs = require("qs");
        config.data = typeof requestBody === "object" ? qs.stringify(requestBody) : requestBody;
      } else {
        config.data = requestBody;
      }
    } else if (method === "GET") {
      // Changes made for Liberty: skip GET query params when endpoint operationsConfig disables them or data is empty
      if (endpointOps.skipGetParams !== true && data && typeof data === "object" && Object.keys(data).length > 0) {
        config.params = data;
      }
    }

    let lastError: any;
    const maxRetries = retryPolicy?.maxRetries || 3;
    let retryCount = 0;

    for (let attempt = 0; attempt <= maxRetries; attempt++) {
      try {
        const isGalaxyApi = url.includes("galaxy") || url.includes("cbosgx");
        const isSbiApi =
          url.includes("sbigeneral") ||
          url.includes("sbi") ||
          url.includes("devapi.sbigeneral.in");

        if (isGalaxyApi) {
          console.log(
            "\n=======================================================",
          );
          console.log(`🌌 [GALAXY API OUTBOUND REQUEST] URL: ${url}`);
          console.log(`[METHOD]: ${method}`);
          console.log(
            `[REQUEST HEADERS]:`,
            JSON.stringify(config.headers, null, 2),
          );
          console.log(
            `[REQUEST BODY]:`,
            typeof config.data === "object"
              ? JSON.stringify(config.data, null, 2)
              : config.data,
          );

          // Generate and log curl command
          const curlHeaders = config.headers || {};
          const curlParts = [
            "curl",
            `-X ${method.toUpperCase()}`,
            `"${url}"`,
          ].concat(
            Object.entries(curlHeaders).map(
              ([key, value]) => `-H "${key}: ${value}"`,
            ),
          );
          if (config.data) {
            const bodyStr =
              typeof config.data === "object"
                ? JSON.stringify(config.data)
                : String(config.data);
            const escapedBody = bodyStr.replace(/'/g, "'\\''");
            curlParts.push(`-d '${escapedBody}'`);
          }
          console.log(`[CURL COMMAND]:\n${curlParts.join(" \\\n  ")}`);
          console.log(
            "=======================================================\n",
          );
        }

        if (isSbiApi) {
          console.log(
            "\n=======================================================",
          );
          console.log(`🏦 [SBI API OUTBOUND REQUEST] URL: ${url}`);
          console.log(`[METHOD]: ${method}`);
          console.log(
            `[REQUEST HEADERS]:`,
            JSON.stringify(config.headers, null, 2),
          );
          console.log(
            `[REQUEST BODY]:`,
            typeof config.data === "object"
              ? JSON.stringify(config.data, null, 2)
              : config.data,
          );

          // Generate and log curl command
          const curlHeaders = config.headers || {};
          const curlParts = [
            "curl",
            `-X ${method.toUpperCase()}`,
            `"${url}"`,
          ].concat(
            Object.entries(curlHeaders).map(
              ([key, value]) => `-H "${key}: ${value}"`,
            ),
          );
          if (config.data) {
            const bodyStr =
              typeof config.data === "object"
                ? JSON.stringify(config.data)
                : String(config.data);
            const escapedBody = bodyStr.replace(/'/g, "'\\''");
            curlParts.push(`-d '${escapedBody}'`);
          }
          console.log(`[CURL COMMAND]:\n${curlParts.join(" \\\n  ")}`);
          console.log(
            "=======================================================\n",
          );
        }

        this.logger.debug(
          `Making REST request (attempt ${attempt + 1}/${maxRetries + 1})`,
          {
            method,
            url,
            hasData: !!config.data,
            hasParams: !!config.params,
            hasAuth,
          },
        );

        let response: any;
        try {
          response = await axios(config);
        } catch (axiosErr: any) {
          // WHY: Many insurers (e.g. Care Health) return 4xx/5xx responses with encrypted payloads.
          // Intercepting and decrypting the error payload provides immediate visibility into insurer validation errors.
          const errData = axiosErr.response?.data;
          const errStatus = axiosErr.response?.status;
          const errEncrypted =
            (typeof errData?.response === "string" && errData.response.includes(":"))
              ? errData.response
              : (typeof errData?.response_payload === "string" && errData.response_payload.includes(":"))
                ? errData.response_payload
                : (typeof errData === "string" && errData.includes(":"))
                  ? errData
                  : null;

          if (errEncrypted) {
            console.log("\n" + "=".repeat(80));
            console.log(`🚨 [ENCRYPTED ERROR RESPONSE RECEIVED] (Status: ${errStatus || "unknown"})`);
            console.log(`URL       : ${url}`);
            console.log(`Operation : ${operation.operationCode || ""}`);
            console.log(`Encrypted Payload:`);
            console.dir(errData, { depth: null, colors: true });
            console.log("-".repeat(80));

            const authConfigId = this.normalizeAuthConfig(endpoint.authConfig)?.authConfigId;
            if (authConfigId) {
              try {
                const decryptedErr = await this.hybridAuthService.decryptResponse(
                  authConfigId,
                  errEncrypted,
                );
                console.log(`🔓 [DECRYPTED ERROR RESPONSE]`);
                if (typeof decryptedErr === "object" && decryptedErr !== null) {
                  console.log(JSON.stringify(decryptedErr, null, 2));
                } else {
                  console.log(decryptedErr);
                }
                console.log("=".repeat(80) + "\n");

                if (typeof errData === "object" && errData !== null) {
                  if (errData.response) {
                    errData.rawEncryptedResponse = errData.response;
                    errData.response = decryptedErr;
                  }
                  errData.decryptedResponse = decryptedErr;
                }
              } catch (dErr) {
                console.warn(`[ERROR DECRYPTION FAILED]: ${dErr.message}`);
                console.log("=".repeat(80) + "\n");
              }
            }
          }
          throw axiosErr;
        }

        // Zurich Kotak CKYC: decrypt the response; if the service token expired,
        // fetch a fresh token and retry ONCE. Skipped completely for every other insurer.
        if (isKotakCkyc && kotakCfg) {
          let dec = decryptKotakResponse(response.data, kotakCfg.clientSecret);
          if (dec.decrypted && isKotakInvalidToken(dec.data)) {
            this.logger.warn("Kotak CKYC token expired - refreshing and retrying once");
            const rebuilt = await buildKotakRequest(data, kotakCfg, true);
            config.headers = {
              ...config.headers,
              Authorization: rebuilt.authorization,
            };
            config.data = rebuilt.body;
            response = await axios(config);
            dec = decryptKotakResponse(response.data, kotakCfg.clientSecret);
          }
          response.data = dec.data;
        }

        const encryptedPayload =
          (typeof response.data?.response === "string" && response.data.response.includes(":"))
            ? response.data.response
            : response.data?.results?.[0]?.encryptedData ??
              response.data?.responseData?.encryptedData ??
              response.data?.encryptedData ??
              response.data?.data?.encryptedData ??
              response.data?.response_payload ??
              response.data?.request_payload ??
              (typeof response.data === "string" && response.data.length > 30 && response.data.includes(":")
                ? response.data
                : null);


        const responseConfig = this.getEncryptionConfig(operation.encryptionLayers).response;

        let responseDataObj = response.data;
        if (typeof responseDataObj === "string") {
          try {
            responseDataObj = JSON.parse(responseDataObj);
            response.data = responseDataObj;
          } catch { }
        }

        let payloadKey = responseConfig?.payloadKey || "ciphertext";
        if (
          !responseConfig?.payloadKey &&
          typeof operation.encryptionLayers === "string" &&
          operation.encryptionLayers.trim() !== ""
        ) {
          payloadKey = operation.encryptionLayers.replace(/[{}"'\s:]/g, "");
        }
        if (!payloadKey) payloadKey = "ciphertext";

        const cipherPayloadKey =
          response.data && typeof response.data === "object"
            ? (response.data[payloadKey] !== undefined
              ? payloadKey
              : Object.keys(response.data).find(
                (k) => k.toLowerCase() === payloadKey.toLowerCase(),
              ))
            : undefined;

        let responsePayload = response.data;
        if (typeof responsePayload === "string") {
          try {
            responsePayload = JSON.parse(responsePayload);
          } catch {
            if (
              responsePayload.trim().length > 20 &&
              !responsePayload.trim().startsWith("{")
            ) {
              responsePayload = { [payloadKey]: responsePayload.trim() };
            }
          }
        }

        const isEncryptedResponse =
          (operation.requiresEncryption === true ||
            authType === "aes_256_gcm") &&
          Boolean(
            (cipherPayloadKey && typeof response.data?.[cipherPayloadKey] === "string" && response.data[cipherPayloadKey].length > 0) ||
            (responsePayload?.[payloadKey] && typeof responsePayload[payloadKey] === "string" && responsePayload[payloadKey].length > 0)
          );

        if (isEncryptedResponse) {
          try {
            const rawCipher =
              (cipherPayloadKey && response.data?.[cipherPayloadKey]) ||
              responsePayload?.[payloadKey] ||
              (cipherPayloadKey ? responsePayload?.[cipherPayloadKey] : undefined);
            const effectivePayloadKey = cipherPayloadKey || payloadKey;

            if (responseConfig.encoding === "base64-json" && !responseConfig.algorithm) {
              const decoded = Buffer.from(rawCipher, "base64").toString("utf8");
              const parsedDecrypted = JSON.parse(decoded);
              if (typeof parsedDecrypted === "object" && parsedDecrypted !== null && !Array.isArray(parsedDecrypted)) {
                response.data = {
                  ...response.data,
                  ...parsedDecrypted,
                  [effectivePayloadKey]: parsedDecrypted,
                };
              } else {
                response.data = parsedDecrypted;
              }
              this.logger.debug("Decoded configured base64 JSON API response", {
                payloadKey: effectivePayloadKey,
                operationCode: operation.operationCode,
              });
            } else {
              const crypto = require("crypto");
              const algorithm = (
                responseConfig.algorithm ||
                responseConfig.encoding ||
                "aes-256-gcm"
              ).toLowerCase();

              const secretKey =
                (responseConfig.keyEnv ? process.env[responseConfig.keyEnv] : undefined) ||
                responseConfig.key ||
                process.env.COMMON_ENCRYPTION_KEY ||
                "CQuYCxIVNyTOt487084UPBMxhS0XxRE4";

              const iv =
                (responseConfig.ivEnv ? process.env[responseConfig.ivEnv] : undefined) ||
                responseConfig.iv ||
                process.env.COMMON_ENCRYPTION_IV ||
                "w6tmvKzUj6Rg";

              let decryptedJsonStr: string;

              if (algorithm.includes("cbc")) {
                const { keyBuffer, ivBuffer } = this.getKeyAndIvBuffers(
                  secretKey,
                  iv,
                  algorithm,
                );
                const decipher = crypto.createDecipheriv(
                  algorithm,
                  keyBuffer,
                  ivBuffer,
                );
                let dec = decipher.update(rawCipher, "base64", "utf8");
                dec += decipher.final("utf8");
                decryptedJsonStr = dec;
              } else {
                const keyBuffer = Buffer.from(secretKey, "utf-8");
                const ivBuffer = Buffer.from(iv, "utf-8");
                const combined = Buffer.from(rawCipher, "base64");
                const authTag = combined.slice(-16);
                const encrypted = combined.slice(0, -16);
                const decipher = crypto.createDecipheriv(
                  algorithm.includes("gcm") ? algorithm : "aes-256-gcm",
                  keyBuffer,
                  ivBuffer,
                );
                decipher.setAuthTag(authTag);
                const decrypted = Buffer.concat([
                  decipher.update(encrypted),
                  decipher.final(),
                ]);
                decryptedJsonStr = decrypted.toString("utf8");
              }

              try {
                const parsedDecrypted = JSON.parse(decryptedJsonStr);
                if (typeof parsedDecrypted === "object" && parsedDecrypted !== null && !Array.isArray(parsedDecrypted)) {
                  response.data = {
                    ...response.data,
                    ...parsedDecrypted,
                    [effectivePayloadKey]: parsedDecrypted,
                  };
                } else {
                  response.data = parsedDecrypted;
                }
              } catch {
                response.data = typeof response.data === 'object' && response.data !== null
                  ? { ...response.data, [effectivePayloadKey]: decryptedJsonStr }
                  : decryptedJsonStr;
              }

              console.log(
                "\n=======================================================",
              );
              console.log(`🔓 [DECRYPTED RESPONSE BODY RECEIVED]:`);
              console.dir(response.data, { depth: null, colors: true });
              console.log(
                "=======================================================\n",
              );
            }
          } catch (e) {
            this.logger.error("Failed to decrypt response", {
              error: e.message,
            });
          }
        }

        const encryptedApiKey =
          response.headers?.["apikey"] ?? response.headers?.["apiKey"];
        const checkSum =
          response.headers?.["checksum"] ?? response.headers?.["checkSum"];

        if (isHybridAuth && encryptedPayload) {
          const authConfigId = this.normalizeAuthConfig(
            endpoint.authConfig,
          )?.authConfigId;

          console.log("\n" + "=".repeat(80));
          console.log(`🔒 [ENCRYPTED RESPONSE RECEIVED] (Status: ${response.status})`);
          console.log(`URL       : ${url}`);
          console.log(`Operation : ${operation.operationCode || ""}`);
          console.log(`Encrypted Payload:`);
          console.dir(response.data, { depth: null, colors: true });
          console.log("-".repeat(80));

          const decryptedBody = await this.hybridAuthService.decryptResponse(
            authConfigId,
            encryptedApiKey,
            encryptedPayload,
            checkSum,
          );

          console.log(`🔓 [DECRYPTED RESPONSE BODY] (Status: ${response.status}):`);
          if (typeof decryptedBody === "object" && decryptedBody !== null) {
            console.log(JSON.stringify(decryptedBody, null, 2));
          } else {
            console.log(decryptedBody);
          }
          console.log("=======================================================\n");

          // WHY: Preserve rawEncryptedResponse and outer wrapper fields (e.g. status, statusMessage)
          // for Care Health (.response / .response_payload); for Galaxy Health (which uses results/encryptedData),
          // downstream field mappings and transforms expect decryptedBody directly as response.body.
          let finalBody: any = decryptedBody;
          if (typeof response.data === "object" && response.data !== null) {
            if (response.data.response) {
              response.data.rawEncryptedResponse = response.data.response;
              response.data.response = decryptedBody;
              response.data.decryptedResponse = decryptedBody;
              finalBody = response.data;
            } else if (response.data.response_payload) {
              response.data.rawEncryptedResponse = response.data.response_payload;
              response.data.response_payload = decryptedBody;
              response.data.decryptedResponse = decryptedBody;
              finalBody = response.data;
            }
          }

          return {
            statusCode: response.status,
            headers: response.headers || {},
            body: finalBody,
            duration: Date.now() - startTime,
            retryCount,
            metadata: { inputDataKeys: Object.keys(data) },
          };
        }

        // ✅ 1. Shriram Invalid Request retry — BEFORE all other checks
        if (
          response.status === 200 &&
          response.data?.MessageResult?.Result === "Failure" &&
          response.data?.MessageResult?.ErrorMessage === "Invalid Request" &&
          attempt < maxRetries
        ) {
          const delay = 3000 + this.calculateBackoff(attempt, retryPolicy);
          this.logger.warn(
            `Shriram returned Invalid Request — retrying in ${delay}ms`,
            {
              attempt: attempt + 1,
              maxRetries,
              operationCode: operation.operationCode,
            },
          );
          await this.sleep(delay);
          continue;
        }

        // ✅ 2. Handle 401
        if (response.status === 401) {
          // Changes made for Liberty: surface clear error when configured static Authorization header returns 401
          if (!hasAuth && hasStaticAuthorization) {
            throw new Error(
              `API operation ${operation.operationCode} returned 401 Unauthorized. The configured static Authorization header was sent and rejected; verify the credential with the insurer.`,
            );
          }

          if (!hasAuth) {
            this.logger.warn(
              "Received 401 and no token-based or static Authorization is configured — returning response as-is",
              {
                url,
                operationCode: operation.operationCode,
              },
            );

            let bodyData = response.data;
            if (typeof bodyData === "string") {
              try {
                bodyData = this.parseHybridResponse(bodyData);
              } catch (e) {
                this.logger.error("Error parsing hybrid response", {
                  error: e.message,
                });
              }
            }

            return {
              statusCode: response.status,
              headers: response.headers || {},
              body: bodyData || {},
              duration: Date.now() - startTime,
              retryCount,
              metadata: {
                inputDataKeys: Object.keys(data),
              },
            };
          }

          // Has auth — clear cache and retry with fresh token
          this.logger.warn("Received 401 — clearing token cache and retrying", {
            url,
            attempt: attempt + 1,
          });

          for (const key of this.tokenCache.keys()) {
            if (key.startsWith(endpoint.id)) {
              this.tokenCache.delete(key);
            }
          }

          const freshHeaders = await this.buildHeaders(endpoint, operation);
          config.headers = freshHeaders;

          const retryResponse = await axios(config);

          if (retryResponse.status === 401) {
            throw new Error(
              retryResponse.data?.description ??
                retryResponse.data?.message ??
                "Authentication failed after token refresh",
            );
          }

          return {
            statusCode: retryResponse.status,
            headers: retryResponse.headers || {},
            body: retryResponse.data || {},
            duration: Date.now() - startTime,
            retryCount: retryCount + 1,
            metadata: {
              inputDataKeys: Object.keys(data),
            },
          };
        }

        // ✅ 3. Handle Chola-style 200 with error code in body
        if (response.data?.code === "900901") {
          throw new Error(
            response.data?.description ??
              response.data?.message ??
              "Invalid credentials",
          );
        }

        this.logger.debug(`REST request completed`, {
          statusCode: response.status,
          duration: Date.now() - startTime,
          attempt: attempt + 1,
        });

        if (!response || response.status === undefined) {
          throw new Error("Invalid response structure from API");
        }

        let bodyData = response.data;

        if (Buffer.isBuffer(bodyData)) {
          const text = bodyData.toString("utf8").trim();
          if (text.startsWith("{") || text.startsWith("[")) {
            try {
              bodyData = JSON.parse(text);
            } catch {
              bodyData = { base64Content: bodyData.toString("base64") };
            }
          } else if (text.startsWith('"') && text.endsWith('"')) {
            try {
              const unwrapped = JSON.parse(text);
              bodyData = typeof unwrapped === "string"
                ? { base64Content: unwrapped.trim() }
                : unwrapped;
            } catch {
              bodyData = { base64Content: bodyData.toString("base64") };
            }
          } else {
            bodyData = { base64Content: bodyData.toString("base64") };
          }
        } else if (typeof bodyData === "string") {
          try {
            bodyData = this.parseHybridResponse(bodyData);
          } catch (e) {
            this.logger.error("Error parsing hybrid response", {
              error: e.message,
            });
          }
          if (typeof bodyData === "string") {
            bodyData = { base64Content: bodyData.trim() };
          }
        }

        if (isSbiApi) {
          console.log(
            "\n=======================================================",
          );
          console.log(`🏦 [SBI API RETURNED BODY]:`);
          console.dir(bodyData, { depth: null, colors: true });
          console.log(
            "=======================================================\n",
          );
          debugger;
        }

        return {
          statusCode: response.status,
          headers: response.headers || {},
          body: bodyData || {},
          duration: Date.now() - startTime,
          retryCount,
          metadata: {
            inputDataKeys: Object.keys(data),
          },
        };
      } catch (error) {
        lastError = error;
        retryCount = attempt;

        if (attempt < maxRetries && this.isRetryableError(error)) {
          const delay = this.calculateBackoff(attempt, retryPolicy);
          this.logger.warn(`Request failed, retrying in ${delay}ms`, {
            attempt: attempt + 1,
            maxRetries,
            errorType: error.constructor?.name,
            errorMessage: error.message,
            errorCode: error.code,
            statusCode: error.response?.status,
            url,
          });
          await this.sleep(delay);
          continue;
        }
        break;
      }
    }

    this.handleRequestError(lastError, retryCount);
  }
  /**
   * Execute SOAP request using database-stored template with actual values
   */
  private async executeSoapRequest(
    endpoint: ApiEndpointConfig,
    operation: ApiOperationConfig,
    data: Record<string, any>,
    retryPolicy?: RetryPolicyConfig,
    authTypeName?: string,
  ): Promise<HttpResponse> {
    const axios = require("axios");
    const startTime = Date.now();

    if (!operation.soapAction) {
      ResponseFactory.validationError(
        [
          {
            code: "SOAP_ACTION_MISSING",
            message: "SOAP action is required for SOAP requests",
          },
        ],
        "Invalid SOAP configuration",
      );
    }

    const test = operation.reqTemplate ? "with template" : "without template";

    // this.logger.debug(`Preparing SOAP request ${test}`, {
    //   url: endpoint.endpointUrl,
    //   soapAction: operation.soapAction,
    // });

    const url = endpoint.endpointUrl || "";
    const isNivaBupa = url.toLowerCase().includes("nivabupa");

    let requestData = data;
    if (isNivaBupa) {
      try {
        let plainText = "";
        if (typeof data === "string") {
          plainText = data;
        } else if (data && typeof data === "object") {
          if (data.pipeString || data.plainText || data.rawRequest || data.text) {
            plainText = data.pipeString || data.plainText || data.rawRequest || data.text;
          } else {
            plainText = Object.entries(data)
              .filter(([key]) => key !== "encparam" && key !== "EncryptionKey")
              .map(
                ([key, val]) =>
                  `${key}=${val !== undefined && val !== null ? val : ""}`,
              )
              .join("|");
          }
        }

        console.log("\n=======================================================");
        console.log("🔗 [NIVA BUPA SOAP PIPE-DELIMITED REQUEST STRING]:");
        console.log(plainText);
        console.log("=======================================================\n");

        const secretKey =
          process.env.NIVABUPA_PAYMENT_SECRET_KEY || "nivabupauat@(!!*()@";
        const encparam = this.cryptoTransformService.encryptAES_CBC_PBKDF2(
          plainText,
          { key: secretKey },
        );

        console.log("🔒 [NIVA BUPA SOAP ENCRYPTED ENCPARAM CIPHERTEXT]:");
        console.log(`encparam=${encparam}`);
        console.log("=======================================================\n");

        requestData = {
          ...data,
          text: plainText,
          plainText,
          pipeString: plainText,
          EncryptionKey: secretKey,
          encryptionKey: secretKey,
          encparam,
          ciphertext: encparam,
        };
      } catch (error) {
        this.logger.error("Failed to encrypt Niva Bupa SOAP request", {
          error: error.message,
          stack: error.stack,
        });
        throw ResponseFactory.internalError(
          `Failed to encrypt Niva Bupa SOAP request: ${error.message}`,
        );
      }
    }

    const templateToUse = operation.reqTemplate;

    // Build SOAP envelope from template (which now contains actual values)
    // or fallback to generic envelope
    const soapEnvelope = operation.reqTemplate
      ? this.buildSoapEnvelopeFromTemplate(operation.reqTemplate, data)
      : this.buildGenericSoapEnvelope(operation.soapAction, data);

    this.logger.debug(`Making SOAP request`, {
      url: endpoint.endpointUrl,
      soapAction: operation.soapAction,
      hasTemplate: !!operation.reqTemplate,
      envelopeLength: soapEnvelope.length,
    });

    // console.log("SOAP Request Envelope:", soapEnvelope);

    const baseHeaders = await this.buildHeaders(endpoint, operation);
    delete baseHeaders["Content-Type"];

    // console.log("SOAP Request Headers:", {
    //   "Content-Type": "text/xml;charset=UTF-8",
    //   SOAPAction: operation.soapAction.trim(),
    //   ...baseHeaders,
    // });

    let lastError: any;
    const maxRetries = retryPolicy?.maxRetries || 3;
    let retryCount = 0;

    for (let attempt = 0; attempt <= maxRetries; attempt++) {
      try {
        const response = await axios.post(endpoint.endpointUrl, soapEnvelope, {
          headers: {
            "Content-Type": "text/xml;charset=UTF-8",
            SOAPAction: `"${operation.soapAction.trim()}"`,
            ...baseHeaders,
          },
          timeout: endpoint.timeoutMs || 30000,
          validateStatus: () => true,
        });

        // console.log("SOAP Raw Response:", {
        //   statusCode: response.status,
        //   statusText: response.statusText,
        //   headers: response.headers,
        //   dataPreview: response.data?.substring(0, 500),
        // });

        this.logger.log(`SOAP request completed`, {
          statusCode: response.status,
          duration: Date.now() - startTime,
          attempt: attempt + 1,
        });

        // Parse SOAP response to JSON with error handling
        let jsonBody: any;
        try {
          jsonBody = this.parseSoapResponseToJson(response.data);
          // console.log(
          //   "✅ SOAP Parsed JSON Response:",
          //   JSON.stringify(jsonBody, null, 2),
          // );
        } catch (parseError) {
          console.error(" Failed to parse SOAP response to JSON:", {
            error: parseError.message,
            stack: parseError.stack,
          });

          // If parsing fails, return raw XML in a structured format
          jsonBody = {
            success: false,
            error: {
              type: "PARSE_ERROR",
              code: "SOAP_PARSE_FAILED",
              message: `Failed to parse SOAP response: ${parseError.message}`,
              details: {
                errorType: parseError.name,
                stack: parseError.stack,
              },
              rawXml: response.data.substring(0, 1000), // First 1000 chars for debugging
            },
          };

          console.error("Returning parse error as JSON:", jsonBody);
        }

        // Always return JSON body (whether success, fault, or parse error)
        return {
          statusCode: response.status,
          headers: response.headers || {},
          body: jsonBody,
          duration: Date.now() - startTime,
          retryCount,
          metadata: {
            inputDataKeys: Object.keys(data),
          },
        };
      } catch (error) {
        lastError = error;
        retryCount = attempt;

        console.error("SOAP Request Error:", {
          attempt: attempt + 1,
          maxRetries,
          error: error.message,
          errorCode: error.code,
          errorResponse: error.response?.data,
          errorStatus: error.response?.status,
        });

        this.logger.error(`SOAP request failed`, {
          attempt: attempt + 1,
          maxRetries,
          error: error.message,
          errorCode: error.code,
          statusCode: error.response?.status,
          duration: Date.now() - startTime,
        });

        if (attempt < maxRetries && this.isRetryableError(error)) {
          const delay = this.calculateBackoff(attempt, retryPolicy);

          this.logger.warn(`SOAP request failed, retrying in ${delay}ms`, {
            attempt: attempt + 1,
            maxRetries,
            error: error.message,
          });

          console.warn(
            `Retrying SOAP request in ${delay}ms (attempt ${attempt + 1}/${maxRetries})`,
          );

          await this.sleep(delay);
          continue;
        }
        break;
      }
    }

    console.error("SOAP Request Failed After All Retries:", {
      totalRetries: retryCount,
      maxRetries,
      finalError: lastError.message,
      duration: Date.now() - startTime,
    });

    this.handleRequestError(lastError, retryCount);
  }

  private async executeGraphqlRequest(
    endpoint: ApiEndpointConfig,
    operation: ApiOperationConfig,
    data: Record<string, any>,
    retryPolicy?: RetryPolicyConfig,
    authTypeName?: string,
  ): Promise<HttpResponse> {
    const axios = require("axios");
    const startTime = Date.now();

    if (!operation.pathTemplate) {
      ResponseFactory.validationError(
        [
          {
            code: "GRAPHQL_QUERY_MISSING",
            message: "GraphQL query is required",
          },
        ],
        "Invalid GraphQL configuration",
      );
    }

    const graphqlQuery = {
      query: operation.pathTemplate,
      variables: data,
    };

    this.logger.debug(`Making GraphQL request`, {
      url: endpoint.endpointUrl,
      hasVariables: Object.keys(data).length > 0,
    });

    try {
      const response = await axios.post(endpoint.endpointUrl, graphqlQuery, {
        headers: {
          "Content-Type": "application/json",
          ...this.buildHeaders(endpoint, operation),
        },
        timeout: endpoint.timeoutMs || 30000,
        validateStatus: () => true,
      });

      // Handle GraphQL errors
      if (response.data?.errors) {
        if (!response.data?.data) {
          // Complete failure - no data returned
          throw new Error(
            `GraphQL errors: ${JSON.stringify(response.data.errors)}`,
          );
        }
        // Partial errors - log but continue
        this.logger.warn("GraphQL returned partial errors", {
          errors: response.data.errors,
        });
      }

      return {
        statusCode: response.status,
        headers: response.headers || {},
        body: response.data?.data || {}, // Extract nested data
        duration: Date.now() - startTime,
        metadata: {
          hasErrors: !!response.data?.errors,
          errors: response.data?.errors,
        },
      };
    } catch (error) {
      this.handleRequestError(error, 0);
    }
  }

  /**
   * Build SOAP envelope from database-stored template that contains actual values
   */
  //   private buildSoapEnvelopeFromTemplate(
  //     template: any,
  //     data: Record<string, any>,
  //   ): string {
  //     // console.log("=== TEMPLATE DEBUG ===");
  //     // console.log("1. Template type:", typeof template);
  //     // console.log("2. Incoming data keys:", Object.keys(data));
  //     // console.log("=====================");

  //     this.logger.debug("Building SOAP envelope from XML template", {
  //       templateType: typeof template,
  //       dataKeys: Object.keys(data),
  //     });

  //     // Validate template is a string
  //     if (typeof template !== "string") {
  //       console.error("Invalid template type:", typeof template);
  //       ResponseFactory.validationError(
  //         [
  //           {
  //             code: "INVALID_TEMPLATE",
  //             message: `Template must be an XML string, got ${typeof template}`,
  //           },
  //         ],
  //         "Invalid SOAP template configuration",
  //       );
  //     }
  //     // console.log("cleaning templateeeeeeeee");

  //     const trimmed = this.cleanTemplate(template);
  //     console.log("trimmedtrimmedtrimmed", trimmed);
  // console.log('🧹 CLEANED TEMPLATE:', JSON.stringify(trimmed.substring(0, 500)));
  // console.log('🧹 STARTS WITH <:', trimmed.startsWith('<'));
  // console.log('🧹 HAS PLACEHOLDER:', trimmed.includes('{{XmlContent}}'));
  //     // Validate it's XML (starts with <)
  //     if (!trimmed.startsWith("<")) {
  //       console.error("Template does not start with <, not valid XML");
  //       ResponseFactory.validationError(
  //         [
  //           {
  //             code: "INVALID_TEMPLATE",
  //             message: "Template must be valid XML starting with <",
  //           },
  //         ],
  //         "Invalid SOAP template configuration",
  //       );
  //     }

  //     // console.log("Template is XML STRING");
  //     // console.log("Template length:", trimmed.length);
  //     // console.log("Template preview:", trimmed.substring(0, 300));

  //     // Check if template has {{XmlContent}} placeholder
  //     if (!trimmed.includes("{{XmlContent}}")) {
  //       // console.log("No {{XmlContent}} placeholder found, using template as-is");
  //       return trimmed;
  //     }

  //     // console.log(
  //     //   "Found {{XmlContent}} placeholder, generating XML from data...",
  //     // );

  //     // Generate XML content from data
  //     let xmlContent: string;
  //     const dataKeys = Object.keys(data);

  //     if (dataKeys.length === 1 && typeof data[dataKeys[0]] === "object") {
  //       // Data has single root key: { "Root": { "Uid": "...", ... } }
  //       // Generate XML with that root element
  //       const rootKey = dataKeys[0];
  //       const rootData = data[rootKey];
  //       xmlContent = this.buildXmlContentFromData(rootData, rootKey);
  //       // console.log(
  //       //   `Data has single root key "${rootKey}", generated XML with root element`,
  //       // );
  //     } else {
  //       // Data has multiple keys at top level: { "Uid": "...", "VendorCode": "...", ... }
  //       // Generate XML without wrapper
  //       xmlContent = this.buildXmlContentFromData(data, null);
  //       // console.log(
  //       //   "Data has multiple top-level keys, generated XML without root wrapper",
  //       // );
  //     }

  //     // console.log("Generated XML content length:", xmlContent.length);
  //     // console.log("Generated XML content preview:", xmlContent.substring(0, 300));

  //     // Replace {{XmlContent}} with generated XML
  //     const result = trimmed.replace("{{XmlContent}}", xmlContent);

  //     // console.log("Final envelope length:", result.length);
  //     // console.log("Final envelope preview:", result.substring(0, 500));

  //     this.logger.debug("SOAP envelope built from XML template", {
  //       envelopeLength: result.length,
  //       hasPlaceholder: true,
  //     });

  //     return result;
  //   }
  private buildSoapEnvelopeFromTemplate(
    template: any,
    data: Record<string, any>,
  ): string {
    const trimmed = this.cleanTemplate(template);

    if (!trimmed.includes("{{XmlContent}}")) {
      return trimmed;
    }

    // UNWRAP if data has a single key that matches template root
    let contentData = data;
    const dataKeys = Object.keys(data);
    const templateRootMatch = trimmed.match(/^<(\w+)/);
    const templateRoot = templateRootMatch ? templateRootMatch[1] : null;

    if (dataKeys.length === 1 && templateRoot === dataKeys[0]) {
      // Data is wrapped with same root as template - unwrap it
      contentData = data[dataKeys[0]];
    }

    // Generate XML content from unwrapped data
    let xmlContent: string;
    const contentKeys = Object.keys(contentData);

    if (
      contentKeys.length === 1 &&
      typeof contentData[contentKeys[0]] === "object"
    ) {
      const rootKey = contentKeys[0];
      const rootData = contentData[rootKey];
      xmlContent = this.buildXmlContentFromData(rootData, rootKey);
    } else {
      xmlContent = this.buildXmlContentFromData(contentData, null);
    }

    const result = trimmed.replace("{{XmlContent}}", xmlContent);
    return result;
  }
  /**
   * Inject incoming data into template
   */
  private injectDataIntoTemplate(
    template: any,
    data: Record<string, any>,
  ): any {
    if (typeof template === "string") {
      // Check if this is a placeholder that needs replacement
      if (template === "{{XmlContent}}") {
        // This will be handled by the parent object that has @_rootElement
        return template; // Keep placeholder for now
      }

      // Check for other placeholders and replace them
      const placeholderMatch = template.match(/^{{(\w+)}}$/);
      if (placeholderMatch) {
        const key = placeholderMatch[1];
        return data[key] !== undefined ? data[key] : template;
      }

      return template;
    }

    if (Array.isArray(template)) {
      return template.map((item) => this.injectDataIntoTemplate(item, data));
    }

    if (template !== null && typeof template === "object") {
      const result: any = {};

      // Check if this object has both @_cdata and #text with {{XmlContent}}
      if (
        template["@_cdata"] === true &&
        template["#text"] === "{{XmlContent}}"
      ) {
        const rootElement = template["@_rootElement"] || null; // Get root element name if specified
        const xmlContent = this.buildXmlContentFromData(data, rootElement);

        result["@_cdata"] = true;
        result["#text"] = xmlContent;

        // Don't copy @_rootElement to result (it's just metadata)
        for (const [key, value] of Object.entries(template)) {
          if (key !== "@_cdata" && key !== "#text" && key !== "@_rootElement") {
            result[key] = this.injectDataIntoTemplate(value, data);
          }
        }

        return result;
      }

      for (const [key, value] of Object.entries(template)) {
        result[key] = this.injectDataIntoTemplate(value, data);
      }

      return result;
    }

    return template;
  }

  /**
   * Build XML content from incoming JSON data
   * @param data - The JSON data to convert
   * @param rootElement - Optional root element name (e.g., "Root", "Request", "PolicyData")
   */
  // private buildXmlContentFromData(
  //   data: Record<string, any>,
  //   rootElement?: string | null,
  // ): string {
  //   const buildXmlNode = (obj: any, indentLevel: number = 0): string => {
  //     const indent = "\t".repeat(indentLevel);
  //     let xml = "";

  //     if (typeof obj === "object" && obj !== null && !Array.isArray(obj)) {
  //       for (const [key, value] of Object.entries(obj)) {
  //         if (value === null || value === undefined || value === "") {
  //           // Empty element
  //           xml += `${indent}<${key}/>\n`;
  //         } else if (typeof value === "object" && !Array.isArray(value)) {
  //           // Nested object
  //           xml += `${indent}<${key}>\n`;
  //           xml += buildXmlNode(value, indentLevel + 1);
  //           xml += `${indent}</${key}>\n`;
  //         } else if (Array.isArray(value)) {
  //           // Array - each item becomes a separate element with the same tag
  //           value.forEach((item) => {
  //             xml += `${indent}<${key}>\n`;
  //             if (typeof item === "object") {
  //               xml += buildXmlNode(item, indentLevel + 1);
  //             } else {
  //               xml += `${indent}\t${item}\n`;
  //             }
  //             xml += `${indent}</${key}>\n`;
  //           });
  //         } else {
  //           // Simple value
  //           xml += `${indent}<${key}>${value}</${key}>\n`;
  //         }
  //       }
  //     }

  //     return xml;
  //   };

  //   const innerXml = buildXmlNode(data, rootElement ? 1 : 0);

  //   // Wrap in root element if specified
  //   if (rootElement) {
  //     return `<${rootElement}>\n${innerXml}</${rootElement}>`;
  //   }

  //   // No wrapper - return just the inner XML
  //   return innerXml;
  // }
  private buildXmlContentFromData(
    data: Record<string, any>,
    rootElement?: string | null,
  ): string {
    const buildXmlNode = (obj: any, indentLevel: number = 0): string => {
      const indent = "\t".repeat(indentLevel);
      let xml = "";

      if (typeof obj === "object" && obj !== null && !Array.isArray(obj)) {
        for (const [key, value] of Object.entries(obj)) {
          // Special handling for IsExistingRGICustomer
          if (
            key === "IsExistingRGICustomer" &&
            (!value || value === "" || value === null)
          ) {
            xml += `${indent}<${key} xsi:nil="true"/>\n`;
          } else if (value === null || value === undefined || value === "") {
            xml += `${indent}<${key}/>\n`;
          } else if (typeof value === "object" && !Array.isArray(value)) {
            xml += `${indent}<${key}>\n`;
            xml += buildXmlNode(value, indentLevel + 1);
            xml += `${indent}</${key}>\n`;
          } else if (Array.isArray(value)) {
            value.forEach((item) => {
              xml += `${indent}<${key}>\n`;
              if (typeof item === "object") {
                xml += buildXmlNode(item, indentLevel + 1);
              } else {
                xml += `${indent}\t${item}\n`;
              }
              xml += `${indent}</${key}>\n`;
            });
          } else {
            xml += `${indent}<${key}>${value}</${key}>\n`;
          }
        }
      }
      return xml;
    };

    const innerXml = buildXmlNode(data, rootElement ? 1 : 0);

    if (rootElement) {
      return `<${rootElement}>\n${innerXml}</${rootElement}>`;
    }
    return innerXml;
  }
  /**
   * Process CDATA sections marked with @_cdata: true
   */
  private processCdataSections(obj: any): any {
    if (Array.isArray(obj)) {
      return obj.map((item) => this.processCdataSections(item));
    }

    if (obj !== null && typeof obj === "object") {
      const result: any = {};

      // Check if this node should be wrapped in CDATA
      if (obj["@_cdata"] === true && obj["#text"]) {
        // XMLBuilder will handle CDATA if we use __cdata property
        return { __cdata: obj["#text"] };
      }

      for (const [key, value] of Object.entries(obj)) {
        if (key === "@_cdata") continue; // Skip the marker
        result[key] = this.processCdataSections(value);
      }
      return result;
    }

    return obj;
  }

  /**
   * Build generic SOAP envelope (fallback when no template exists)
   */
  private buildGenericSoapEnvelope(
    soapAction: string,
    data: Record<string, any>,
  ): string {
    const envelope = {
      "soap:Envelope": {
        "@_xmlns:soap": "http://schemas.xmlsoap.org/soap/envelope/",
        "@_xmlns:xsi": "http://www.w3.org/2001/XMLSchema-instance",
        "@_xmlns:xsd": "http://www.w3.org/2001/XMLSchema",
        "soap:Body": {
          [soapAction]: this.jsonToXmlObject(data),
        },
      },
    };

    const xmlString = this.xmlBuilder.build(envelope);

    this.logger.debug("Built generic SOAP envelope", {
      soapAction,
      dataKeys: Object.keys(data),
      envelopeLength: xmlString.length,
    });

    return `<?xml version="1.0" encoding="UTF-8"?>\n${xmlString}`;
  }

  /**
   * Parse unusual Hybrid XML+JSON Responses that some APIs (like IndusInd) return
   */
  private parseHybridResponse(data: any): any {
    if (typeof data !== "string") return data;

    const trimmed = data.trim();
    if (!trimmed) return {};

    // Check for concatenated XML and JSON like: <PolicyDetails>...</PolicyDetails>{ "CoverageList": [...] }
    const match = trimmed.match(/(>)\s*([{\[])/);
    if (match) {
      this.logger.warn(
        "Detected concatenated XML+JSON response. Attempting to split and parse.",
      );
      const splitIndex = match.index! + 1;
      const xmlString = trimmed.substring(0, splitIndex).trim();
      const jsonString = trimmed.substring(splitIndex).trim();

      try {
        const parsedXml = this.cleanParsedXml(this.xmlParser.parse(xmlString));
        const parsedJson = JSON.parse(jsonString);
        return {
          ...parsedXml,
          ...parsedJson,
        };
      } catch (e) {
        this.logger.error("Failed to parse split XML+JSON response", {
          error: e.message,
        });
        return data;
      }
    }

    // Check if it's pure XML that Axios didn't parse
    if (trimmed.startsWith("<") && trimmed.endsWith(">")) {
      try {
        const parsedXml = this.xmlParser.parse(trimmed);
        return this.cleanParsedXml(parsedXml);
      } catch (e) {
        return data;
      }
    }

    // Check if it's pure JSON that Axios failed to parse
    if (
      (trimmed.startsWith("{") && trimmed.endsWith("}")) ||
      (trimmed.startsWith("[") && trimmed.endsWith("]"))
    ) {
      try {
        return JSON.parse(trimmed);
      } catch (e) {
        return data;
      }
    }

    return data;
  }

  /**
   * Parse SOAP XML response to JSON object
   */
  // private parseSoapResponseToJson(xml: string): Record<string, any> {
  //   try {
  //     this.logger.debug("Parsing SOAP response", {
  //       xmlLength: xml.length,
  //       xmlPreview: xml.substring(0, 200),
  //     });

  //     // Parse outer SOAP XML to JSON
  //     const parsed = this.xmlParser.parse(xml);

  //     // console.log("=== SOAP RESPONSE PARSING DEBUG ===");
  //     // console.log("Parsed keys:", Object.keys(parsed));

  //     // Find SOAP Envelope
  //     let envelope = null;
  //     for (const key of Object.keys(parsed)) {
  //       if (key === "Envelope" || key.endsWith(":Envelope")) {
  //         envelope = parsed[key];
  //         break;
  //       }
  //     }

  //     if (!envelope) {
  //       this.logger.error("SOAP envelope not found", {
  //         availableKeys: Object.keys(parsed),
  //       });
  //       ResponseFactory.internalError("Invalid SOAP response: No envelope found");
  //     }

  //     // Find SOAP Body
  //     let body = null;
  //     for (const key of Object.keys(envelope)) {
  //       if (key === "Body" || key.endsWith(":Body")) {
  //         body = envelope[key];
  //         break;
  //       }
  //     }

  //     if (!body) {
  //       this.logger.error("SOAP body not found");
  //       ResponseFactory.internalError("Invalid SOAP response: No body found");
  //     }

  //     // Check for SOAP Fault
  //     let fault: any = null;
  //     for (const key of Object.keys(body)) {
  //       if (key === "Fault" || key.endsWith(":Fault")) {
  //         fault = body[key];
  //         break;
  //       }
  //     }

  //     if (fault) {
  //       const faultCode =
  //         (typeof fault.faultcode === "object"
  //           ? fault.faultcode["#text"]
  //           : fault.faultcode) ||
  //         (typeof fault.Code === "object" ? fault.Code["#text"] : fault.Code) ||
  //         "UNKNOWN";

  //       const faultString =
  //         (typeof fault.faultstring === "object"
  //           ? fault.faultstring["#text"]
  //           : fault.faultstring) ||
  //         (typeof fault.Reason === "object"
  //           ? fault.Reason["#text"]
  //           : fault.Reason) ||
  //         "Unknown SOAP fault";

  //       return {
  //         success: false,
  //         error: {
  //           type: "SOAP_FAULT",
  //           code: faultCode,
  //           message: faultString,
  //           details: fault.detail || fault.Detail,
  //         },
  //       };
  //     }

  //     // Find response element
  //     const responseKey = Object.keys(body).find((key) => {
  //       if (key.startsWith("@_")) return false;
  //       if (key.toLowerCase().includes("fault")) return false;
  //       return true;
  //     });

  //     if (!responseKey) {
  //       this.logger.warn("No response element found in SOAP body");
  //       return {};
  //     }

  //     const responseData = body[responseKey];

  //     // Clean parsed XML (remove @ attributes)
  //     let cleanedResponse =
  //       typeof responseData === "object" && responseData !== null
  //         ? this.cleanParsedXml(responseData)
  //         : { value: responseData };

  //     // console.log("cleanedResponse (before inner XML parsing):", cleanedResponse);

  //     // **NEW: Parse inner XML strings to JSON**
  //     cleanedResponse = this.parseInnerXmlStrings(cleanedResponse);

  //     // console.log("SOAP Parsed JSON Response:", JSON.stringify(cleanedResponse, null, 2));

  //     return cleanedResponse;
  //   } catch (error) {
  //     this.logger.error("Failed to parse SOAP response", {
  //       error: error.message,
  //       stack: error.stack,
  //     });

  //     return {
  //       success: false,
  //       error: {
  //         type: "PARSE_ERROR",
  //         code: "XML_PARSE_FAILED",
  //         message: error.message,
  //         details: {
  //           errorType: error.name,
  //           xmlPreview: xml.substring(0, 500),
  //         },
  //       },
  //     };
  //   }
  // }
  private parseSoapResponseToJson(xml: string): Record<string, any> {
    // ── Guard: handle non-string input gracefully ─────────────────────────
    if (!xml) return {};

    if (typeof xml !== "string") {
      this.logger.warn(
        "parseSoapResponseToJson received non-string, cleaning directly",
        {
          type: typeof xml,
        },
      );
      const cleaned = this.cleanParsedXml(xml);
      return this.parseInnerXmlStrings(cleaned);
    }

    // ── rest of your existing parseSoapResponseToJson code unchanged ──────
    try {
      this.logger.debug("Parsing SOAP response", {
        xmlLength: xml.length,
        xmlPreview: xml.substring(0, 200),
      });

      const parsed = this.xmlParser.parse(xml);

      let envelope = null;
      for (const key of Object.keys(parsed)) {
        if (key === "Envelope" || key.endsWith(":Envelope")) {
          envelope = parsed[key];
          break;
        }
      }

      if (!envelope) {
        this.logger.error("SOAP envelope not found", {
          availableKeys: Object.keys(parsed),
        });
        ResponseFactory.internalError(
          "Invalid SOAP response: No envelope found",
        );
      }

      let body = null;
      for (const key of Object.keys(envelope)) {
        if (key === "Body" || key.endsWith(":Body")) {
          body = envelope[key];
          break;
        }
      }

      if (!body) {
        this.logger.error("SOAP body not found");
        ResponseFactory.internalError("Invalid SOAP response: No body found");
      }

      let fault: any = null;
      for (const key of Object.keys(body)) {
        if (key === "Fault" || key.endsWith(":Fault")) {
          fault = body[key];
          break;
        }
      }

      if (fault) {
        const faultCode =
          (typeof fault.faultcode === "object"
            ? fault.faultcode["#text"]
            : fault.faultcode) ||
          (typeof fault.Code === "object" ? fault.Code["#text"] : fault.Code) ||
          "UNKNOWN";

        const faultString =
          (typeof fault.faultstring === "object"
            ? fault.faultstring["#text"]
            : fault.faultstring) ||
          (typeof fault.Reason === "object"
            ? fault.Reason["#text"]
            : fault.Reason) ||
          "Unknown SOAP fault";

        return {
          success: false,
          error: {
            type: "SOAP_FAULT",
            code: faultCode,
            message: faultString,
            details: fault.detail || fault.Detail,
          },
        };
      }

      const responseKey = Object.keys(body).find((key) => {
        if (key.startsWith("@_")) return false;
        if (key.toLowerCase().includes("fault")) return false;
        return true;
      });

      if (!responseKey) {
        this.logger.warn("No response element found in SOAP body");
        return {};
      }

      const responseData = body[responseKey];

      let cleanedResponse =
        typeof responseData === "object" && responseData !== null
          ? this.cleanParsedXml(responseData)
          : { value: responseData };

      cleanedResponse = this.parseInnerXmlStrings(cleanedResponse);

      return cleanedResponse;
    } catch (error) {
      this.logger.error("Failed to parse SOAP response", {
        error: error.message,
        stack: error.stack,
      });

      return {
        success: false,
        error: {
          type: "PARSE_ERROR",
          code: "XML_PARSE_FAILED",
          message: error.message,
          details: {
            errorType: error.name,
            xmlPreview: xml.substring(0, 500),
          },
        },
      };
    }
  }
  /**
   * Recursively parse any inner XML strings to JSON objects
   */
  private parseInnerXmlStrings(obj: any): any {
    if (typeof obj === "string") {
      // Check if this string is XML (plain or HTML-encoded)
      if (this.looksLikeXml(obj)) {
        try {
          // Decode HTML entities if present
          const decodedXml = this.decodeHtmlEntities(obj);

          // console.log("🔍 Detected inner XML string, parsing...");
          // console.log("Original:", obj.substring(0, 100));
          // console.log("Decoded:", decodedXml.substring(0, 100));

          // Parse the inner XML
          const parsedInnerXml = this.xmlParser.parse(decodedXml);

          // Clean and recursively parse
          const cleaned = this.cleanParsedXml(parsedInnerXml);
          const result = this.parseInnerXmlStrings(cleaned);

          // console.log("✅ Parsed inner XML:", JSON.stringify(result, null, 2));

          return result;
        } catch (error) {
          console.warn(
            "⚠️ Failed to parse inner XML, returning as string:",
            error.message,
          );
          return obj; // Return original string if parsing fails
        }
      }
      return obj;
    }

    if (Array.isArray(obj)) {
      return obj.map((item) => this.parseInnerXmlStrings(item));
    }

    if (obj !== null && typeof obj === "object") {
      const result: any = {};
      for (const [key, value] of Object.entries(obj)) {
        result[key] = this.parseInnerXmlStrings(value);
      }
      return result;
    }

    return obj;
  }

  /**
   * Check if a string looks like XML
   */
  private looksLikeXml(str: string): boolean {
    if (typeof str !== "string") return false;

    const trimmed = str.trim();

    // Check for HTML-encoded XML: &lt;Root&gt; or &lt;root&gt;
    if (trimmed.includes("&lt;") && trimmed.includes("&gt;")) {
      return true;
    }

    // Check for plain XML: <Root> or <root>
    if (trimmed.startsWith("<") && trimmed.endsWith(">")) {
      return true;
    }

    return false;
  }

  /**
   * Decode HTML entities in a string
   */
  private decodeHtmlEntities(str: string): string {
    return str
      .replace(/&lt;/g, "<")
      .replace(/&gt;/g, ">")
      .replace(/&amp;/g, "&")
      .replace(/&quot;/g, '"')
      .replace(/&#39;/g, "'")
      .replace(/&apos;/g, "'");
  }

  /**
   * Clean parsed XML data by removing XML artifacts
   */
  private cleanParsedXml(obj: any): any {
    if (Array.isArray(obj)) {
      return obj.map((item) => this.cleanParsedXml(item));
    }

    if (obj !== null && typeof obj === "object") {
      const cleaned: any = {};

      for (const [key, value] of Object.entries(obj)) {
        // Skip XML attributes unless they're important
        if (key.startsWith("@_")) {
          continue;
        }

        // Handle text nodes
        if (key === "#text") {
          return value;
        }

        // Handle CDATA
        if (key === "__cdata") {
          return value;
        }

        cleaned[key] = this.cleanParsedXml(value);
      }

      return cleaned;
    }

    return obj;
  }

  /**
   * Convert JSON object to XML-compatible object structure (for generic envelope)
   */
  private jsonToXmlObject(obj: any): any {
    if (Array.isArray(obj)) {
      return obj.map((item) => this.jsonToXmlObject(item));
    }

    if (obj !== null && typeof obj === "object") {
      const result: any = {};
      for (const [key, value] of Object.entries(obj)) {
        result[key] = this.jsonToXmlObject(value);
      }
      return result;
    }

    return obj;
  }

  private buildUrl(
    baseUrl: string,
    pathTemplate?: string,
    data?: Record<string, any>,
    contextData?: Record<string, any>,
  ): string {
    if (!pathTemplate) return baseUrl;

    let url = `${baseUrl}${pathTemplate}`;
    const mergedData = { ...contextData, ...data };

    if (mergedData && Object.keys(mergedData).length > 0) {
      const toSnakeCase = (str: string) =>
        str.replace(/[A-Z]/g, (letter) => `_${letter.toLowerCase()}`);

      const snakeMap: Record<string, any> = {};
      for (const [key, value] of Object.entries(mergedData)) {
        snakeMap[toSnakeCase(key)] = value;
        snakeMap[key] = value;
      }

      url = url.replace(/\{(\w+)\}/g, (match, placeholder) => {
        const resolved = snakeMap[placeholder];
        return resolved !== undefined && resolved !== null
          ? encodeURIComponent(String(resolved))
          : match;
      });
    }

    return url;
  }

  private async buildHeaders(
    endpoint: ApiEndpointConfig,
    operation: ApiOperationConfig,
    contextData?: Record<string, any>,
    data?: Record<string, any>,
  ): Promise<Record<string, string>> {
    let parsedHeaders: Record<string, string> = {};

    if (operation.headersConfig) {
      if (typeof operation.headersConfig === "string") {
        let temp = JSON.parse(operation.headersConfig);
        // if still string → parse again
        if (typeof temp === "string") {
          temp = JSON.parse(temp);
        }

        parsedHeaders = temp;
      } else {
        parsedHeaders = { ...operation.headersConfig };
      }
    }

    // WHY: Support dynamic template expressions {{variable}} in header configurations
    // (e.g. Authorization: Bearer {{token}} or x-request-id: {{requestId}}) by evaluating paths against merged context
    if (parsedHeaders && (contextData || data)) {
      const mergedContext = { ...data, ...contextData };
      const resolvePath = (obj: any, path: string) => {
        const direct = path.split(".").reduce((acc, part) => (acc != null ? acc[part] : undefined), obj);
        if (direct !== undefined && direct !== null) return direct;
        if (path === "token") {
          return obj.token ?? obj.tokenResponse?.token ?? obj.tokenResponse?.response?.token ?? obj.rawResponseBody?.response?.token;
        }
        return undefined;
      };

      for (const [k, v] of Object.entries(parsedHeaders)) {
        if (typeof v === "string" && v.includes("{{")) {
          parsedHeaders[k] = v.replace(/\{\{\s*([\w\.\-]+)\s*\}\}/g, (match, expr) => {
            const val = resolvePath(mergedContext, expr);
            return val !== undefined && val !== null ? String(val) : match;
          });
        }
      }
    }

    // WHY: Default User-Agent and Accept headers prevent insurer firewalls/WAFs from blocking API requests
    const headers: Record<string, string> = {
      "Content-Type": "application/json",
      // "User-Agent": "PostmanRuntime/7.39.0",
      Accept: "*/*",
      ...parsedHeaders,
    };

    const authHeaders = await this.getAuthToken(endpoint);

    if (authHeaders) {
      Object.assign(headers, authHeaders);
    }

    this.logger.debug("Final request headers", {
      headerKeys: Object.keys(headers),
    });

    return headers;
  }

  // Changes made for Liberty: declarative encryption config, CBC key/IV buffer, and static auth helpers
  private getKeyAndIvBuffers(
    secretKey: string,
    iv: string,
    algorithm: string,
  ): { keyBuffer: Buffer; ivBuffer: Buffer } {
    const keyLength = algorithm.includes("256")
      ? 32
      : algorithm.includes("192")
        ? 24
        : 16;
    const ivLength = 16;

    const keyBuffer = Buffer.alloc(keyLength, 0);
    const srcKey = Buffer.from(secretKey, "utf-8");
    srcKey.copy(keyBuffer, 0, 0, Math.min(srcKey.length, keyLength));

    const ivBuffer = Buffer.alloc(ivLength, 0);
    const srcIv = Buffer.from(iv, "utf-8");
    srcIv.copy(ivBuffer, 0, 0, Math.min(srcIv.length, ivLength));

    return { keyBuffer, ivBuffer };
  }

  private getEncryptionConfig(encryptionLayers?: string | Record<string, any> | string[]): {
    request: {
      payloadKey: string;
      encoding: string;
      algorithm?: string;
      key?: string;
      iv?: string;
      keyEnv?: string;
      ivEnv?: string;
    };
    response: {
      payloadKey: string;
      encoding: string;
      algorithm?: string;
      key?: string;
      iv?: string;
      keyEnv?: string;
      ivEnv?: string;
    };
  } {
    const defaults = {
      request: { payloadKey: "ciphertext", encoding: "aes-256-gcm" },
      response: { payloadKey: "ciphertext", encoding: "aes-256-gcm" },
    };
    if (!encryptionLayers) return defaults;
    const configuredValue = typeof encryptionLayers === "string"
      ? encryptionLayers.trim()
      : "";
    try {
      const parsed = typeof encryptionLayers === "string"
        ? JSON.parse(configuredValue)
        : encryptionLayers;
      if (parsed && typeof parsed === "object" && !Array.isArray(parsed) && parsed.request) {
        return {
          request: { ...defaults.request, ...(parsed.request || {}) },
          response: { ...defaults.response, ...(parsed.response || {}) },
        };
      }
      if (Array.isArray(parsed) && typeof parsed[0] === "string") {
        return {
          request: { ...defaults.request, payloadKey: parsed[0] },
          response: { ...defaults.response, payloadKey: parsed[0] },
        };
      }
      if (parsed && typeof parsed === "object") {
        const firstKey = Object.keys(parsed)[0];
        if (firstKey) {
          const legacy = { payloadKey: firstKey, encoding: "aes-256-gcm" };
          return { request: legacy, response: legacy };
        }
      }
      if (typeof parsed === "string" && parsed.trim()) {
        const legacy = { payloadKey: parsed.trim(), encoding: "aes-256-gcm" };
        return { request: legacy, response: legacy };
      }
    } catch {
    }

    const key = configuredValue.match(/[A-Za-z_][A-Za-z0-9_]*/)?.[0];
    const legacy = { payloadKey: key || defaults.request.payloadKey, encoding: "aes-256-gcm" };
    return { request: legacy, response: legacy };
  }

  private getEndpointOperationsConfig(
    endpoint: ApiEndpointConfig,
  ): Record<string, any> {
    if (!endpoint.operationsConfig) return {};
    if (typeof endpoint.operationsConfig === "object") {
      return endpoint.operationsConfig;
    }
    try {
      const parsed = JSON.parse(endpoint.operationsConfig);
      return parsed && typeof parsed === "object" && !Array.isArray(parsed)
        ? parsed
        : {};
    } catch {
      return {};
    }
  }

  private hasStaticAuthorization(operation: ApiOperationConfig): boolean {
    try {
      let headers: any = operation.headersConfig;
      if (typeof headers === "string") {
        headers = JSON.parse(headers);
        if (typeof headers === "string") headers = JSON.parse(headers);
      }
      if (!headers || typeof headers !== "object") return false;

      return Object.entries(headers).some(
        ([name, value]) =>
          name.toLowerCase() === "authorization" &&
          typeof value === "string" &&
          value.trim().length > 0,
      );
    } catch {
      return false;
    }
  }

  private tokenCache = new Map<
    string,
    { token: string; expiresAt: number; headerName: string }
  >();
  private async getAuthToken(
    endpoint: ApiEndpointConfig,
  ): Promise<Record<string, string> | null> {
    const authConfig = this.normalizeAuthConfig(endpoint.authConfig);
    if (!authConfig) return null;

    const tokenSource = authConfig.tokenSource?.toUpperCase();
    const hasAuth = tokenSource && tokenSource !== "NONE";
    // ===== NONE =====
    if (!tokenSource || tokenSource === "NONE") {
      return null;
    }

    const cacheKey = `${endpoint.id}_${tokenSource}`;
    const cached = this.tokenCache.get(cacheKey);

    if (cached && cached.expiresAt > Date.now()) {
      this.logger.debug("Using cached token", { cacheKey });
      return { [cached.headerName]: cached.token };
    }

    let token: string;
    let expiresIn = 3600;
    let headerName = authConfig.headerName || "Authorization";
    let scheme = authConfig.scheme ?? "";

    switch (tokenSource) {
      // =====================
      // STATIC
      // =====================
      case "STATIC":
      case "JWT": {
        if (!authConfig.token) {
          ResponseFactory.validationError(
            [{ code: "TOKEN_MISSING", message: "token required" }],
            "Invalid auth configuration",
          );
        }
        token = authConfig.token;
        break;
      }

      // =====================
      // ENV
      // =====================
      case "ENV": {
        if (!authConfig.envKey) {
          ResponseFactory.validationError(
            [{ code: "ENV_KEY_MISSING", message: "envKey required" }],
            "Invalid auth configuration",
          );
        }

        const envToken = process.env[authConfig.envKey];

        if (!envToken) {
          ResponseFactory.validationError(
            [{ code: "ENV_TOKEN_MISSING", message: "ENV token not found" }],
            "ENV token missing",
          );
        }

        token = envToken;
        break;
      }

      // =====================
      // BASIC
      // =====================
      case "BASIC": {
        if (!authConfig.username || !authConfig.password) {
          ResponseFactory.validationError(
            [
              {
                code: "BASIC_CREDENTIALS_MISSING",
                message: "username/password required",
              },
            ],
            "Invalid BASIC configuration",
          );
        }

        const encoded = Buffer.from(
          `${authConfig.username}:${authConfig.password}`,
        ).toString("base64");

        scheme = "Basic";
        token = encoded;
        break;
      }

      // =====================
      // API_KEY
      // =====================
      case "API_KEY": {
        if (!authConfig.apiKey) {
          ResponseFactory.validationError(
            [{ code: "API_KEY_MISSING", message: "apiKey required" }],
            "Invalid API_KEY configuration",
          );
        }

        headerName = authConfig.apiKeyHeaderName || "X-API-Key";
        token = authConfig.apiKey;
        scheme = ""; // no Bearer prefix
        break;
      }

      // =====================
      // OAUTH2
      // =====================
      case "OAUTH2": {
        const axios = require("axios");

        if (!authConfig.tokenUrl) {
          ResponseFactory.validationError(
            [{ code: "TOKEN_URL_MISSING", message: "tokenUrl required" }],
            "Invalid OAuth2 configuration",
          );
        }

        const tokenHeaders: Record<string, string> = {
          "User-Agent": "PostmanRuntime/7.39.0",
          Accept: "*/*",
          ...(authConfig.headers || {}),
        };

        const tokenBody: Record<string, any> = {
          grant_type: authConfig.grantType || "client_credentials",
          ...(authConfig.body || {}),
        };
        // BASIC auth mode
        if (authConfig.authMode === "BASIC") {
          if (!authConfig.basicToken) {
            ResponseFactory.validationError(
              [{ code: "BASIC_TOKEN_MISSING", message: "basicToken required" }],
              "Invalid OAuth2 configuration",
            );
          }
          tokenHeaders["Authorization"] = `Basic ${authConfig.basicToken}`;
        }

        if (authConfig.authMode === "BODY") {
          if (authConfig.clientId) tokenBody.client_id = authConfig.clientId;
          if (authConfig.clientSecret)
            tokenBody.client_secret = authConfig.clientSecret;
        }

        const isForm =
          tokenHeaders["Content-Type"] === "application/x-www-form-urlencoded";

        let response;
        try {
          const method = (authConfig.method || "POST").toUpperCase();
          const requestConfig: any = {
            method,
            url: authConfig.tokenUrl,
            headers: tokenHeaders,
            timeout: 10000,
          };
          if (method !== "GET") {
            requestConfig.data = isForm
              ? new URLSearchParams(tokenBody).toString()
              : tokenBody;
          }
          response = await axios(requestConfig);

          this.logger.debug("OAuth2 Token Response", {
            status: response.status,
            tokenPath: authConfig.tokenPath,
          });
        } catch (error) {
          const errorData = error.response?.data;
          this.logger.error("OAuth2 Token Request Failed", {
            status: error.response?.status,
            error: error.message,
            errorDetails: errorData,
            tokenUrl: authConfig.tokenUrl,
            params: isForm ? "urlencoded" : "json",
          });

          ResponseFactory.error(
            `Failed to fetch OAuth2 token: ${errorData?.error_description || errorData?.error || error.message}`,
            [
              {
                code: "OAUTH2_TOKEN_FAILED",
                message: error.message,
                details: errorData,
              },
            ],
            error.response?.status || 500,
          );
        }

        const tokenPath = authConfig.tokenPath || "access_token";
        const expiresPath = authConfig.expiresInPath;

        token = this.getValueByPath(response.data, tokenPath);
        if (expiresPath && expiresPath.trim() !== "") {
          expiresIn = this.getValueByPath(response.data, expiresPath) || 3600;
        } else {
          expiresIn = 0;
        }

        if (!token) {
          ResponseFactory.internalError(
            `OAuth2 token not found at path '${tokenPath}'`,
          );
        }

        scheme = authConfig.scheme ?? "";

        break;
      }
      default:
        this.logger.warn(`Unknown tokenSource: ${tokenSource}`);
        return null;
    }

    const finalToken = scheme ? `${scheme} ${token}` : token;
    // Cache token (5 sec early expiry)
    this.tokenCache.set(cacheKey, {
      token: finalToken,
      expiresAt: Date.now() + expiresIn * 1000 - 5000,
      headerName,
    });

    this.logger.debug("Token generated and cached", {
      tokenSource,
      headerName,
      expiresIn,
    });

    return { [headerName]: finalToken };
  }
  private getValueByPath(obj: any, path: string): any {
    return path.split(".").reduce((acc, key) => acc?.[key], obj);
  }
  private handleRequestError(error: any, retryCount: number): never {
    const statusCode = error.response?.status;
    const errorMessage = error.response?.data?.message || error.message;

    if (error.code === "ECONNREFUSED" || error.code === "ENOTFOUND") {
      ResponseFactory.serviceUnavailable(
        `Unable to connect to external API: ${errorMessage}`,
      );
    }

    if (error.code === "ETIMEDOUT" || error.code === "ECONNABORTED") {
      ResponseFactory.requestTimeout(
        `Request timed out after ${retryCount + 1} attempts: ${errorMessage}`,
      );
    }

    if (statusCode === 400) {
      ResponseFactory.badRequest(`API returned bad request: ${errorMessage}`);
    }

    if (statusCode === 401 || statusCode === 403) {
      ResponseFactory.unauthorized(
        `API authentication failed: ${errorMessage}`,
      );
    }

    if (statusCode === 404) {
      ResponseFactory.notFound(`API resource not found: ${errorMessage}`);
    }

    if (statusCode === 429) {
      ResponseFactory.error(
        `Rate limit exceeded: ${errorMessage}`,
        [{ code: "RATE_LIMIT_EXCEEDED", message: errorMessage }],
        429,
      );
    }

    if (statusCode >= 500) {
      ResponseFactory.serviceUnavailable(
        `External API server error: ${errorMessage}`,
      );
    }

    ResponseFactory.internalError(`External API call failed: ${errorMessage}`);
  }

  private isRetryableError(error: any): boolean {
    if (error.response) {
      const status = error.response.status;
      return (
        status === 408 || status === 429 || status === 503 || status >= 500
      );
    }
    return ["ECONNRESET", "ETIMEDOUT", "ECONNABORTED", "ENOTFOUND"].includes(
      error.code,
    );
  }

  private calculateBackoff(
    attempt: number,
    policy?: RetryPolicyConfig,
  ): number {
    const baseDelay = policy?.initialDelayMs || 1000;
    const multiplier = policy?.backoffMultiplier || 2;
    const maxDelay = policy?.maxDelayMs || 30000;

    const delay = Math.min(baseDelay * Math.pow(multiplier, attempt), maxDelay);

    const jitter = Math.random() * 0.1 * delay;
    return Math.floor(delay + jitter);
  }

  private sleep(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }

  private getOrCreateCircuitBreaker(endpointId: string): CircuitBreaker {
    if (!this.circuitBreakers.has(endpointId)) {
      this.circuitBreakers.set(
        endpointId,
        new CircuitBreaker({
          failureThreshold: 5,
          resetTimeout: 60000,
          halfOpenMaxAttempts: 2,
        }),
      );
    }
    return this.circuitBreakers.get(endpointId)!;
  }

  private async resolveKeyValueName(kvId: string): Promise<string> {
    try {
      const result = await this.grpcValidation.execute<any>(
        "api_engine",
        "GetApiEngineKeyValueStore",
        { id: kvId },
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
        `Failed to resolve configuration: ${error.message}`,
      );
    }
  }
}