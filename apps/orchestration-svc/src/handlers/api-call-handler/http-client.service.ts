import { Injectable, Logger } from "@nestjs/common";
import { 
  ApiEndpointConfig, 
  ApiOperationConfig, 
  HttpResponse, 
  RetryPolicyConfig 
} from "./interfaces/types";
import { ResponseFactory } from "@app/shared";
import { CircuitBreaker } from '@app/shared';
import { DynamicGrpcValidationService } from "@app/shared/grpc/validation/dynamic-grpc-validation.service";
import { XMLParser, XMLBuilder } from 'fast-xml-parser';

@Injectable()
export class HttpClientService {
  private readonly logger = new Logger(HttpClientService.name);
  private circuitBreakers = new Map<string, CircuitBreaker>();
  private xmlParser: XMLParser;
  private xmlBuilder: XMLBuilder;

  constructor (
    private readonly grpcValidation: DynamicGrpcValidationService,
  ) {
    // Initialize XML parser with optimized settings
    this.xmlParser = new XMLParser({
      ignoreAttributes: false,
      attributeNamePrefix: '@_',
      textNodeName: '#text',
      parseAttributeValue: true,
      parseTagValue: true,
      trimValues: true,
      removeNSPrefix: true, 
      processEntities: true,
      htmlEntities: true
    });

    // Initialize XML builder for SOAP requests
    this.xmlBuilder = new XMLBuilder({
      ignoreAttributes: false,
      attributeNamePrefix: '@_',
      textNodeName: '#text',
      format: true,
      indentBy: '  ',
      suppressEmptyNode: true
    });
  }

  private normalizeAuthConfig(authConfig: any): Record<string, any> | null {
    if (!authConfig) return null;

    // If stored as JSON string (very common with Prisma Json)
    if (typeof authConfig === 'string') {
      try {
        return JSON.parse(authConfig);
      } catch {
        ResponseFactory.validationError(
          [{ code: 'INVALID_AUTH_CONFIG', message: 'Auth config is not valid JSON' }],
          'Invalid authentication configuration'
        );
      }
    }

    // Prisma JsonValue / plain object
    if (typeof authConfig === 'object') {
      return authConfig as Record<string, any>;
    }

    return null;
  }

  async executeRequest(
    endpoint: ApiEndpointConfig,
    operation: ApiOperationConfig,
    transformedData: Record<string, any>,
    retryPolicy?: RetryPolicyConfig,
    protocolName?: string,
    authTypeName?: string
  ): Promise<HttpResponse> {
    // Validate inputs
    this.validateRequestInputs(endpoint, operation, transformedData);

    const circuitBreaker = this.getOrCreateCircuitBreaker(endpoint.id);

    try {
      this.logger.debug(`Executing ${protocolName || 'REST'} request`, {
        endpointId: endpoint.id,
        operationId: operation.id,
        url: endpoint.endpointUrl,
        protocol: protocolName
      });

      return await circuitBreaker.execute(() =>
        this.makeRequest(endpoint, operation, transformedData, retryPolicy, protocolName, authTypeName)
      );
    } catch (error) {
      this.logger.error(`HTTP request failed`, {
        endpointId: endpoint.id,
        operationId: operation.id,
        error: error.message,
        stack: error.stack
      });
      throw error;
    }
  }

  private validateRequestInputs(
    endpoint: ApiEndpointConfig,
    operation: ApiOperationConfig,
    data: Record<string, any>
  ): void {
    if (!endpoint || !endpoint.id || !endpoint.endpointUrl) {
      ResponseFactory.validationError(
        [{ code: 'INVALID_ENDPOINT', message: 'Invalid API endpoint configuration' }],
        'Invalid endpoint configuration'
      );
    }

    if (!operation || !operation.id) {
      ResponseFactory.validationError(
        [{ code: 'INVALID_OPERATION', message: 'Invalid API operation configuration' }],
        'Invalid operation configuration'
      );
    }

    if (!data || typeof data !== 'object') {
      ResponseFactory.validationError(
        [{ code: 'INVALID_REQUEST_DATA', message: 'Request data must be a valid object' }],
        'Invalid request data'
      );
    }
  }

  private async makeRequest(
    endpoint: ApiEndpointConfig,
    operation: ApiOperationConfig,
    data: Record<string, any>,
    retryPolicy?: RetryPolicyConfig,
    protocolName?: string,
    authTypeName?: string
  ): Promise<HttpResponse> {
    const protocol = (protocolName || 'rest').toLowerCase();
          
    switch (protocol) {
      case 'rest':
        return this.executeRestRequest(endpoint, operation, data, retryPolicy, authTypeName);
      case 'soap':
        return this.executeSoapRequest(endpoint, operation, data, retryPolicy, authTypeName);
      case 'graphql':
        return this.executeGraphqlRequest(endpoint, operation, data, retryPolicy, authTypeName);
      default:
        ResponseFactory.badRequest(`Unsupported protocol: ${protocol}`);
    }
  }

  private async executeRestRequest(
    endpoint: ApiEndpointConfig,
    operation: ApiOperationConfig,
    data: Record<string, any>,
    retryPolicy?: RetryPolicyConfig,
    authTypeName?: string
  ): Promise<HttpResponse> {
    const axios = require('axios');
    const startTime = Date.now();

    const url = this.buildUrl(endpoint.endpointUrl, operation.pathTemplate, data);
    const headers = this.buildHeaders(endpoint, operation, authTypeName);
    const method = (await this.resolveKeyValueName(operation.httpMethodId || 'POST')).toUpperCase();

    // Validate HTTP method
    const validMethods = ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'];
    if (!validMethods.includes(method)) {
      ResponseFactory.badRequest(`Invalid HTTP method: ${method}`);
    }

    const config: any = {
      method,
      url,
      headers,
      timeout: endpoint.timeoutMs || 30000,
      validateStatus: () => true
    };

    // Set request body or query params based on method
    if (['POST', 'PUT', 'PATCH'].includes(method)) {
      config.data = data;
    } else if (method === 'GET') {
      config.params = data;
    }

    let lastError: any;
    const maxRetries = retryPolicy?.maxRetries || 3;
    let retryCount = 0;

    for (let attempt = 0; attempt <= maxRetries; attempt++) {
      try {
        this.logger.debug(`Making REST request (attempt ${attempt + 1}/${maxRetries + 1})`, {
          method,
          url,
          hasData: !!config.data,
          hasParams: !!config.params
        });

        const response = await axios(config);

        this.logger.debug(`REST request completed`, {
          statusCode: response.status,
          duration: Date.now() - startTime,
          attempt: attempt + 1
        });

        // Validate response structure
        if (!response || response.status === undefined) {
          throw new Error('Invalid response structure from API');
        }

        return {
          statusCode: response.status,
          headers: response.headers || {},
          body: response.data || {},
          duration: Date.now() - startTime,
          retryCount
        };
      } catch (error) {
        lastError = error;
        retryCount = attempt;

        if (attempt < maxRetries && this.isRetryableError(error)) {
          const delay = this.calculateBackoff(attempt, retryPolicy);
          this.logger.warn(`Request failed, retrying in ${delay}ms`, {
            attempt: attempt + 1,
            maxRetries,
            error: error.message
          });
          await this.sleep(delay);
          continue;
        }
        break;
      }
    }

    this.handleRequestError(lastError, retryCount);
  }

private async executeSoapRequest(
  endpoint: ApiEndpointConfig,
  operation: ApiOperationConfig,
  data: Record<string, any>,
  retryPolicy?: RetryPolicyConfig,
  authTypeName?: string
): Promise<HttpResponse> {
  const axios = require('axios');
  const startTime = Date.now();

  if (!operation.soapAction) {
    ResponseFactory.validationError(
      [{ code: 'SOAP_ACTION_MISSING', message: 'SOAP action is required for SOAP requests' }],
      'Invalid SOAP configuration'
    );
  }

  // Build SOAP envelope from JSON data
  const soapEnvelope = this.buildSoapEnvelope(operation.soapAction, data);

  this.logger.debug(`Making SOAP request`, {
    url: endpoint.endpointUrl,
    soapAction: operation.soapAction,
    envelopeLength: soapEnvelope.length
  });

  // Log the SOAP request envelope
  console.log('📤 SOAP Request Envelope:', soapEnvelope);

  // Build headers once to log them
  const baseHeaders = this.buildHeaders(endpoint, operation, authTypeName);
  delete baseHeaders['Content-Type']; // Remove to avoid conflict with SOAP's text/xml

  console.log('📋 SOAP Request Headers:', {
    'Content-Type': 'text/xml;charset=UTF-8',
    'SOAPAction': operation.soapAction,
    ...baseHeaders
  });

  let lastError: any;
  const maxRetries = retryPolicy?.maxRetries || 3;
  let retryCount = 0;

  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      const response = await axios.post(endpoint.endpointUrl, soapEnvelope, {
        headers: {
          'Content-Type': 'text/xml;charset=UTF-8',
          'SOAPAction': operation.soapAction,
          ...baseHeaders
        },
        timeout: endpoint.timeoutMs || 30000,
        validateStatus: () => true
      });

      // Log raw SOAP response
      console.log('SOAP Raw Response:', {
        statusCode: response.status,
        statusText: response.statusText,
        headers: response.headers,
        data: response.data
      });

      this.logger.log(`SOAP request completed`, {
        statusCode: response.status,
        statusText: response.statusText,
        duration: Date.now() - startTime,
        responseLength: response.data?.length,
        retryCount,
        attempt: attempt + 1
      });

      // Log response headers
      this.logger.debug(`SOAP response headers`, {
        headers: response.headers
      });

      // Parse SOAP XML response to JSON
      const jsonBody = this.parseSoapResponseToJson(response.data);

      // Log parsed JSON response
      console.log('SOAP Parsed JSON Response:', JSON.stringify(jsonBody, null, 2));

      this.logger.log(`SOAP response parsed successfully`, {
        statusCode: response.status,
        parsedBodyKeys: Object.keys(jsonBody),
        duration: Date.now() - startTime
      });

      // Log complete response object
      const httpResponse: HttpResponse = {
        statusCode: response.status,
        headers: response.headers || {},
        body: jsonBody,
        duration: Date.now() - startTime,
        retryCount
      };

      console.log('Final HTTP Response Object:', JSON.stringify(httpResponse, null, 2));

      this.logger.log(`SOAP request fully processed`, {
        statusCode: httpResponse.statusCode,
        bodyKeys: Object.keys(httpResponse.body),
        duration: httpResponse.duration,
        retryCount: httpResponse.retryCount
      });

      return httpResponse;

    } catch (error) {
      lastError = error;
      retryCount = attempt;

      // Log error details
      console.error(' SOAP Request Error:', {
        attempt: attempt + 1,
        maxRetries,
        error: error.message,
        errorCode: error.code,
        errorResponse: error.response?.data,
        errorStatus: error.response?.status,
        stack: error.stack
      });

      this.logger.error(`SOAP request failed`, {
        attempt: attempt + 1,
        maxRetries,
        error: error.message,
        errorCode: error.code,
        statusCode: error.response?.status,
        responseData: error.response?.data,
        duration: Date.now() - startTime
      });

      if (attempt < maxRetries && this.isRetryableError(error)) {
        const delay = this.calculateBackoff(attempt, retryPolicy);
        
        this.logger.warn(`SOAP request failed, retrying in ${delay}ms`, {
          attempt: attempt + 1,
          maxRetries,
          error: error.message,
          nextRetryDelay: delay
        });

        console.warn(`⚠️  Retrying SOAP request in ${delay}ms (attempt ${attempt + 1}/${maxRetries})`);
        
        await this.sleep(delay);
        continue;
      }
      break;
    }
  }

  // Log final failure
  console.error('💥 SOAP Request Failed After All Retries:', {
    totalRetries: retryCount,
    maxRetries,
    finalError: lastError.message,
    errorDetails: lastError.response?.data,
    duration: Date.now() - startTime
  });

  this.logger.error(`SOAP request exhausted all retries`, {
    retryCount,
    maxRetries,
    error: lastError.message,
    errorCode: lastError.code,
    duration: Date.now() - startTime
  });

  this.handleRequestError(lastError, retryCount);
}
  private async executeGraphqlRequest(
    endpoint: ApiEndpointConfig,
    operation: ApiOperationConfig,
    data: Record<string, any>,
    retryPolicy?: RetryPolicyConfig,
    authTypeName?: string
  ): Promise<HttpResponse> {
    const axios = require('axios');
    const startTime = Date.now();

    if (!operation.pathTemplate) {
      ResponseFactory.validationError(
        [{ code: 'GRAPHQL_QUERY_MISSING', message: 'GraphQL query is required' }],
        'Invalid GraphQL configuration'
      );
    }

    const graphqlQuery = {
      query: operation.pathTemplate,
      variables: data
    };

    this.logger.debug(`Making GraphQL request`, {
      url: endpoint.endpointUrl,
      hasVariables: Object.keys(data).length > 0
    });

    try {
      const response = await axios.post(endpoint.endpointUrl, graphqlQuery, {
        headers: {
          'Content-Type': 'application/json',
          ...this.buildHeaders(endpoint, operation, authTypeName)
        },
        timeout: endpoint.timeoutMs || 30000,
        validateStatus: () => true
      });

      // Handle GraphQL errors
      if (response.data?.errors) {
        if (!response.data?.data) {
          // Complete failure - no data returned
          throw new Error(`GraphQL errors: ${JSON.stringify(response.data.errors)}`);
        }
        // Partial errors - log but continue
        this.logger.warn('GraphQL returned partial errors', {
          errors: response.data.errors
        });
      }

      return {
        statusCode: response.status,
        headers: response.headers || {},
        body: response.data?.data || {}, // Extract nested data
        duration: Date.now() - startTime,
        metadata: {
          hasErrors: !!response.data?.errors,
          errors: response.data?.errors
        }
      };
    } catch (error) {
      this.handleRequestError(error, 0);
    }
  }

  /**
   * Parse SOAP XML response to JSON object
   * ✅ CRITICAL: This must ALWAYS return JSON, never XML string
   */
  private parseSoapResponseToJson(xml: string): Record<string, any> {
    try {
      this.logger.debug('Parsing SOAP response', {
        xmlLength: xml.length,
        xmlPreview: xml.substring(0, 200)
      });

      // Parse XML to JSON
      const parsed = this.xmlParser.parse(xml);

      // Handle different SOAP envelope namespaces
      const envelope = 
        parsed['soap:Envelope'] || 
        parsed['SOAP-ENV:Envelope'] || 
        parsed['soapenv:Envelope'] ||
        parsed['Envelope'];

      if (!envelope) {
        this.logger.error('SOAP envelope not found', { 
          availableKeys: Object.keys(parsed),
          xmlPreview: xml.substring(0, 500)
        });
        ResponseFactory.internalError('Invalid SOAP response: No envelope found');
      }

      // Extract Body
      const body = 
        envelope['soap:Body'] || 
        envelope['SOAP-ENV:Body'] || 
        envelope['soapenv:Body'] ||
        envelope['Body'];

      if (!body) {
        this.logger.error('SOAP body not found', { 
          envelopeKeys: Object.keys(envelope)
        });
        ResponseFactory.internalError('Invalid SOAP response: No body found');
      }

      // Check for SOAP Fault
      const fault = 
        body['soap:Fault'] || 
        body['SOAP-ENV:Fault'] || 
        body['soapenv:Fault'] ||
        body['Fault'];

      if (fault) {
        const faultCode = fault.faultcode || fault.Code || 'UNKNOWN';
        const faultString = fault.faultstring || fault.Reason || 'Unknown SOAP fault';
        const faultDetail = fault.detail || fault.Detail;

        this.logger.error('SOAP Fault received', {
          faultCode,
          faultString,
          faultDetail
        });

        ResponseFactory.error(
          `SOAP Fault: ${faultString}`,
          [{
            code: faultCode,
            message: faultString,
            details: faultDetail
          }],
          500
        );
      }

      // Find the response element (skip SOAP-specific keys)
      const soapKeys = ['soap:', 'SOAP-ENV:', 'soapenv:', 'xmlns'];
      const responseKey = Object.keys(body).find(key => 
        !soapKeys.some(prefix => key.startsWith(prefix))
      );

      if (!responseKey) {
        this.logger.warn('No response element found in SOAP body', {
          bodyKeys: Object.keys(body)
        });
        return {}; // Return empty object instead of null
      }

      const responseData = body[responseKey];

      this.logger.debug('SOAP response parsed successfully', {
        responseKey,
        dataKeys: typeof responseData === 'object' ? Object.keys(responseData) : 'primitive'
      });

      // Return the response data as JSON
      // Handle both object and primitive responses
      if (typeof responseData === 'object' && responseData !== null) {
        return this.cleanParsedXml(responseData);
      }

      // If response is primitive, wrap it
      return { value: responseData };

    } catch (error) {
      this.logger.error('Failed to parse SOAP response', {
        error: error.message,
        stack: error.stack,
        xmlPreview: xml.substring(0, 500)
      });

      ResponseFactory.internalError(
        `Failed to parse SOAP response: ${error.message}`
      );
    }
  }

  /**
   * Clean parsed XML data by removing XML artifacts
   */
  private cleanParsedXml(obj: any): any {
    if (Array.isArray(obj)) {
      return obj.map(item => this.cleanParsedXml(item));
    }

    if (obj !== null && typeof obj === 'object') {
      const cleaned: any = {};

      for (const [key, value] of Object.entries(obj)) {
        // Skip XML attributes unless they're important
        if (key.startsWith('@_')) {
          continue;
        }

        // Handle text nodes
        if (key === '#text') {
          return value;
        }

        cleaned[key] = this.cleanParsedXml(value);
      }

      return cleaned;
    }

    return obj;
  }

  /**
   * Build SOAP envelope from JSON data
   */
  private buildSoapEnvelope(soapAction: string, data: Record<string, any>): string {
    const envelope = {
      'soap:Envelope': {
        '@_xmlns:soap': 'http://schemas.xmlsoap.org/soap/envelope/',
        '@_xmlns:xsi': 'http://www.w3.org/2001/XMLSchema-instance',
        '@_xmlns:xsd': 'http://www.w3.org/2001/XMLSchema',
        'soap:Body': {
          [soapAction]: this.jsonToXmlObject(data)
        }
      }
    };

    const xmlString = this.xmlBuilder.build(envelope);

    this.logger.debug('Built SOAP envelope', {
      soapAction,
      dataKeys: Object.keys(data),
      envelopeLength: xmlString.length
    });

    return `<?xml version="1.0" encoding="UTF-8"?>\n${xmlString}`;
  }

  /**
   * Convert JSON object to XML-compatible object structure
   */
  private jsonToXmlObject(obj: any): any {
    if (Array.isArray(obj)) {
      return obj.map(item => this.jsonToXmlObject(item));
    }

    if (obj !== null && typeof obj === 'object') {
      const result: any = {};
      for (const [key, value] of Object.entries(obj)) {
        result[key] = this.jsonToXmlObject(value);
      }
      return result;
    }

    return obj;
  }

  private buildUrl(baseUrl: string, pathTemplate?: string, data?: Record<string, any>): string {
    if (!pathTemplate) return baseUrl;

    let url = `${baseUrl}${pathTemplate}`;

    // Replace path parameters
    if (data) {
      for (const [key, value] of Object.entries(data)) {
        if (value !== undefined && value !== null) {
          url = url.replace(`{${key}}`, encodeURIComponent(String(value)));
        }
      }
    }

    return url;
  }

  private buildHeaders(
    endpoint: ApiEndpointConfig,
    operation: ApiOperationConfig,
    authTypeName?: string
  ): Record<string, string> {
    const headers: Record<string, string> = {
      'User-Agent': 'WorkflowEngine/1.0',
      ...operation.headersConfig
    };

  if (!headers['Content-Type']) {
    headers['Content-Type'] = 'application/json';
  }


    const authConfig = this.normalizeAuthConfig(endpoint.authConfig);

    if (!authConfig || !authTypeName) {
      return headers;
    }

    const authType = authTypeName.toLowerCase();

    switch (authType) {
      case 'bearer': {
        if (!authConfig.token) {
          ResponseFactory.validationError(
            [{ code: 'AUTH_TOKEN_MISSING', message: 'Bearer token is required' }],
            'Invalid authentication configuration'
          );
        }
        headers['Authorization'] = `Bearer ${authConfig.token}`;
        break;
      }

      case 'basic': {
        if (!authConfig.username || !authConfig.password) {
          ResponseFactory.validationError(
            [{ code: 'AUTH_CREDENTIALS_MISSING', message: 'Username and password are required' }],
            'Invalid authentication configuration for basic auth'
          );
        }
        const credentials = Buffer.from(
          `${authConfig.username}:${authConfig.password}`
        ).toString('base64');
        headers['Authorization'] = `Basic ${credentials}`;
        break;
      }

      case 'api_key': {
        if (!authConfig.apiKey) {
          ResponseFactory.validationError(
            [{ code: 'API_KEY_MISSING', message: 'API key is required' }],
            'Invalid authentication configuration'
          );
        }
        const headerName = authConfig.headerName || 'X-API-Key';
        headers[headerName] = authConfig.apiKey;
        break;
      }

      default:
        this.logger.warn(`Unknown authentication type: ${authType}`);
    }

    return headers;
  }

  private handleRequestError(error: any, retryCount: number): never {
    const statusCode = error.response?.status;
    const errorMessage = error.response?.data?.message || error.message;

    if (error.code === 'ECONNREFUSED' || error.code === 'ENOTFOUND') {
      ResponseFactory.serviceUnavailable(
        `Unable to connect to external API: ${errorMessage}`
      );
    }

    if (error.code === 'ETIMEDOUT' || error.code === 'ECONNABORTED') {
      ResponseFactory.requestTimeout(
        `Request timed out after ${retryCount + 1} attempts: ${errorMessage}`
      );
    }

    if (statusCode === 400) {
      ResponseFactory.badRequest(`API returned bad request: ${errorMessage}`);
    }

    if (statusCode === 401 || statusCode === 403) {
      ResponseFactory.unauthorized(`API authentication failed: ${errorMessage}`);
    }

    if (statusCode === 404) {
      ResponseFactory.notFound(`API resource not found: ${errorMessage}`);
    }

    if (statusCode === 429) {
      ResponseFactory.error(
        `Rate limit exceeded: ${errorMessage}`,
        [{ code: 'RATE_LIMIT_EXCEEDED', message: errorMessage }],
        429
      );
    }

    if (statusCode >= 500) {
      ResponseFactory.serviceUnavailable(
        `External API server error: ${errorMessage}`
      );
    }

    ResponseFactory.internalError(
      `External API call failed: ${errorMessage}`
    );
  }

  private isRetryableError(error: any): boolean {
    if (error.response) {
      const status = error.response.status;
      return status === 408 || status === 429 || status === 503 || status >= 500;
    }
    return ['ECONNRESET', 'ETIMEDOUT', 'ECONNABORTED', 'ENOTFOUND'].includes(error.code);
  }

  private calculateBackoff(attempt: number, policy?: RetryPolicyConfig): number {
    const baseDelay = policy?.initialDelayMs || 1000;
    const multiplier = policy?.backoffMultiplier || 2;
    const maxDelay = policy?.maxDelayMs || 30000;

    const delay = Math.min(baseDelay * Math.pow(multiplier, attempt), maxDelay);
    
    const jitter = Math.random() * 0.1 * delay;
    return Math.floor(delay + jitter);
  }

  private sleep(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  private getOrCreateCircuitBreaker(endpointId: string): CircuitBreaker {
    if (!this.circuitBreakers.has(endpointId)) {
      this.circuitBreakers.set(endpointId, new CircuitBreaker({
        failureThreshold: 5,
        resetTimeout: 60000,
        halfOpenMaxAttempts: 2
      }));
    }
    return this.circuitBreakers.get(endpointId)!;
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