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

@Injectable()
export class HttpClientService {
  private readonly logger = new Logger(HttpClientService.name);
  private circuitBreakers = new Map<string, CircuitBreaker>();

  constructor (
        private readonly grpcValidation: DynamicGrpcValidationService,

  ) {}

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
    console.log('transformedDatatransformedData', transformedData);
    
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
    console.log('dataaaaaaaaaaaaaaaaaaaa', data);
    
    const protocol = (protocolName || 'rest').toLowerCase();
    console.log('protocolprotocol', protocol);
    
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

  console.log('dataaaaaaaaaa', data);
  

    const axios = require('axios');
    const startTime = Date.now();

    const url = this.buildUrl(endpoint.endpointUrl, operation.pathTemplate, data);
    const headers = this.buildHeaders(endpoint, operation, authTypeName);
    const method = (await this.resolveKeyValueName(operation.httpMethodId || 'POST')).toUpperCase();;
    console.log('methodmethod', method);
    

    // Validate HTTP method
    const validMethods = ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'];
    if (!validMethods.includes(method)) {
      ResponseFactory.badRequest(`Invalid HTTP method: ${method}`);
    }

    const config: any = {
      method,
      url,
      headers,
      timeout: endpoint.timeoutMs || 30000, // Default 30 seconds
      validateStatus: () => true // Handle all status codes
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
        console.log('req body', config.data);
        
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
          body: response.data,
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

    // Enhanced error handling
    this.handleRequestError(lastError, retryCount);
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

    // Default error
    ResponseFactory.internalError(
      `External API call failed: ${errorMessage}`
    );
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

    const soapEnvelope = this.buildSoapEnvelope(operation.soapAction, data);

    this.logger.debug(`Making SOAP request`, {
      url: endpoint.endpointUrl,
      soapAction: operation.soapAction
    });

    try {
      const response = await axios.post(endpoint.endpointUrl, soapEnvelope, {
        headers: {
          'Content-Type': 'text/xml;charset=UTF-8',
          'SOAPAction': operation.soapAction,
          ...this.buildHeaders(endpoint, operation, authTypeName)
        },
        timeout: endpoint.timeoutMs || 30000
      });

      return {
        statusCode: response.status,
        headers: response.headers,
        body: this.parseSoapResponse(response.data),
        duration: Date.now() - startTime
      };
    } catch (error) {
      this.handleRequestError(error, 0);
    }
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
        timeout: endpoint.timeoutMs || 30000
      });

      // Check for GraphQL errors
      if (response.data?.errors) {
        throw new Error(`GraphQL errors: ${JSON.stringify(response.data.errors)}`);
      }

      return {
        statusCode: response.status,
        headers: response.headers,
        body: response.data.data,
        duration: Date.now() - startTime
      };
    } catch (error) {
      this.handleRequestError(error, 0);
    }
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
    'Content-Type': 'application/json',
    'User-Agent': 'WorkflowEngine/1.0',
    ...operation.headersConfig
  };

  const authConfig = this.normalizeAuthConfig(endpoint.authConfig);

  this.logger.debug('Resolved auth config', {
    authTypeName,
    authConfig
  });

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
        this.logger.error('Basic auth missing credentials', {
          username: authConfig.username,
          password: authConfig.password
        });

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


  private buildSoapEnvelope(soapAction: string, data: Record<string, any>): string {
    return `<?xml version="1.0" encoding="UTF-8"?>
<soap:Envelope xmlns:soap="http://schemas.xmlsoap.org/soap/envelope/">
  <soap:Body>
    <${soapAction}>
      ${this.objectToXml(data)}
    </${soapAction}>
  </soap:Body>
</soap:Envelope>`;
  }

  private objectToXml(obj: Record<string, any>, indent: string = '      '): string {
    return Object.entries(obj)
      .map(([key, value]) => {
        if (typeof value === 'object' && !Array.isArray(value)) {
          return `${indent}<${key}>\n${this.objectToXml(value, indent + '  ')}\n${indent}</${key}>`;
        }
        return `${indent}<${key}>${this.escapeXml(String(value))}</${key}>`;
      })
      .join('\n');
  }

  private escapeXml(str: string): string {
    return str
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&apos;');
  }

  private parseSoapResponse(xml: string): any {
    // Simplified XML parsing - use a proper XML parser in production (e.g., fast-xml-parser)
    const bodyMatch = xml.match(/<soap:Body>(.*?)<\/soap:Body>/s);
    if (bodyMatch) {
      return { rawXml: bodyMatch[1].trim() };
    }
    return { rawXml: xml };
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
    const maxDelay = policy?.maxDelayMs || 30000; // Max 30 seconds

    const delay = Math.min(baseDelay * Math.pow(multiplier, attempt), maxDelay);
    
    // Add jitter to prevent thundering herd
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
