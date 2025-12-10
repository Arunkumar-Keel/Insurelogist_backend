import { Injectable, Logger } from "@nestjs/common";
import { ApiEndpointConfig, ApiOperationConfig, HttpResponse, RetryPolicyConfig } from "../interfaces/types";
import { DynamicGrpcValidationService } from "../../../../../../libs/shared/src/grpc/dynamic-grpc-validation.service";

@Injectable()
export class HttpClientService {
  private readonly logger = new Logger(HttpClientService.name);
  private circuitBreakers = new Map<string, CircuitBreaker>();
  constructor (
        private readonly grpcValidation: DynamicGrpcValidationService
  ){}

  async executeRequest(
    endpoint: ApiEndpointConfig,
    operation: ApiOperationConfig,
    transformedData: Record<string, any>,
    retryPolicy?: RetryPolicyConfig,
    protocolName?: string,  
    authTypeName?: string    
  ): Promise<HttpResponse> {
    const circuitBreaker = this.getOrCreateCircuitBreaker(endpoint.id);

    try {
      this.logger.debug(`Executing ${operation.protocolId || endpoint.protocolId} request`, {
        endpointId: endpoint.id,
        operationId: operation.id,
        url: endpoint.endpointUrl
      });

      return await circuitBreaker.execute(() =>
        this.makeRequest(endpoint, operation, transformedData, retryPolicy, protocolName ,authTypeName )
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

  private async makeRequest(
    endpoint: ApiEndpointConfig,
    operation: ApiOperationConfig,
    data: Record<string, any>,
    retryPolicy?: RetryPolicyConfig,
    protocolName?: string,
    authTypeName?: string
  ): Promise<HttpResponse> {
const protocol = protocolName || 'rest';
    switch (protocol) {
      case 'rest':
        return this.executeRestRequest(endpoint, operation, data, retryPolicy,authTypeName);
      case 'soap':
        return this.executeSoapRequest(endpoint, operation, data, retryPolicy, authTypeName);
      case 'graphql':
        return this.executeGraphqlRequest(endpoint, operation, data, retryPolicy, authTypeName);
      default:
        throw new Error(`Unsupported protocol: ${protocol}`);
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

    const config: any = {
      method: operation.httpMethodId || 'POST',
      url,
      headers,
      timeout: endpoint.timeoutMs || 15000,
      validateStatus: () => true // Handle all status codes
    };

    if (['POST', 'PUT', 'PATCH'].includes(config.method.toUpperCase())) {
      config.data = data;
    } else if (config.method.toUpperCase() === 'GET') {
      config.params = data;
    }

    let lastError: any;
    const maxRetries = retryPolicy?.maxRetries || 3;
    let retryCount = 0;

    for (let attempt = 0; attempt <= maxRetries; attempt++) {
      try {
        this.logger.debug(`Making REST request (attempt ${attempt + 1}/${maxRetries + 1})`, {
          method: config.method,
          url: config.url
        });

        const response = await axios(config);
        
        this.logger.debug(`REST request completed`, {
          statusCode: response.status,
          duration: Date.now() - startTime
        });

        return {
          statusCode: response.status,
          headers: response.headers,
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

    throw lastError;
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
    
    const soapEnvelope = this.buildSoapEnvelope(operation.soapAction || '', data);
    
    this.logger.debug(`Making SOAP request`, {
      url: endpoint.endpointUrl,
      soapAction: operation.soapAction
    });

    const response = await axios.post(endpoint.endpointUrl, soapEnvelope, {
      headers: {
        'Content-Type': 'text/xml;charset=UTF-8',
        'SOAPAction': operation.soapAction || '',
        ...this.buildHeaders(endpoint, operation, authTypeName)
      },
      timeout: endpoint.timeoutMs || 15000
    });

    return {
      statusCode: response.status,
      headers: response.headers,
      body: this.parseSoapResponse(response.data),
      duration: Date.now() - startTime
    };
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
    
    const graphqlQuery = {
      query: operation.pathTemplate, // GraphQL query string
      variables: data
    };

    this.logger.debug(`Making GraphQL request`, {
      url: endpoint.endpointUrl
    });

    const response = await axios.post(endpoint.endpointUrl, graphqlQuery, {
      headers: {
        'Content-Type': 'application/json',
        ...this.buildHeaders(endpoint, operation, authTypeName)
      },
      timeout: endpoint.timeoutMs || 15000
    });

    return {
      statusCode: response.status,
      headers: response.headers,
      body: response.data.data,
      duration: Date.now() - startTime
    };
  }

  private buildUrl(baseUrl: string, pathTemplate?: string, data?: Record<string, any>): string {
    if (!pathTemplate) return baseUrl;

    let url = `${baseUrl}${pathTemplate}`;
    
    // Replace path parameters
    if (data) {
      for (const [key, value] of Object.entries(data)) {
        url = url.replace(`{${key}}`, encodeURIComponent(String(value)));
      }
    }

    return url;
  }

  private buildHeaders(endpoint: ApiEndpointConfig, operation: ApiOperationConfig, authTypeName?: string   ): Record<string, string> {
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      ...operation.headersConfig
    };

    // Add authentication
    if (endpoint.authConfig  && authTypeName) {
      switch (authTypeName) {
        case 'bearer':
          headers['Authorization'] = `Bearer ${endpoint.authConfig.token}`;
          break;
        case 'basic':
          const credentials = Buffer.from(
            `${endpoint.authConfig.username}:${endpoint.authConfig.password}`
          ).toString('base64');
          headers['Authorization'] = `Basic ${credentials}`;
          break;
        // case 'api_key':
        //   headers[endpoint.authConfig.headerName || 'X-API-Key'] = endpoint.authConfig.apiKey;
        //   break;
      }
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

  private objectToXml(obj: Record<string, any>): string {
    return Object.entries(obj)
      .map(([key, value]) => `<${key}>${value}</${key}>`)
      .join('\n');
  }

  private parseSoapResponse(xml: string): any {
    // Simplified XML parsing - use a proper XML parser in production
    const bodyMatch = xml.match(/<soap:Body>(.*?)<\/soap:Body>/s);
    if (bodyMatch) {
      return { rawXml: bodyMatch[1] };
    }
    return { rawXml: xml };
  }

  private isRetryableError(error: any): boolean {
    if (error.response) {
      const status = error.response.status;
      return status === 408 || status === 429 || status >= 500;
    }
    return error.code === 'ECONNRESET' || error.code === 'ETIMEDOUT';
  }

  private calculateBackoff(attempt: number, policy?: RetryPolicyConfig): number {
    const baseDelay = policy?.initialDelayMs || 1000;
    const multiplier = policy?.backoffMultiplier || 2;
    const maxDelay = policy?.maxDelayMs || 10000;

    return Math.min(baseDelay * Math.pow(multiplier, attempt), maxDelay);
  }

  private sleep(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  private getOrCreateCircuitBreaker(endpointId: string): CircuitBreaker {
    if (!this.circuitBreakers.has(endpointId)) {
      this.circuitBreakers.set(endpointId, new CircuitBreaker({
        failureThreshold: 5,
        resetTimeout: 60000
      }));
    }
    return this.circuitBreakers.get(endpointId)!;
  }
}

// ============================================================================
// 5. CIRCUIT BREAKER IMPLEMENTATION
// ============================================================================

class CircuitBreaker {
  private state: 'CLOSED' | 'OPEN' | 'HALF_OPEN' = 'CLOSED';
  private failureCount = 0;
  private lastFailureTime?: number;
  private successCount = 0;

  constructor(private config: { failureThreshold: number; resetTimeout: number }) {}

  async execute<T>(fn: () => Promise<T>): Promise<T> {
    if (this.state === 'OPEN') {
      if (Date.now() - this.lastFailureTime! >= this.config.resetTimeout) {
        this.state = 'HALF_OPEN';
        this.successCount = 0;
      } else {
        throw new Error('Circuit breaker is OPEN');
      }
    }

    try {
      const result = await fn();
      this.onSuccess();
      return result;
    } catch (error) {
      this.onFailure();
      throw error;
    }
  }

  private onSuccess(): void {
    this.failureCount = 0;
    
    if (this.state === 'HALF_OPEN') {
      this.successCount++;
      if (this.successCount >= 2) {
        this.state = 'CLOSED';
        this.successCount = 0;
      }
    }
  }

  private onFailure(): void {
    this.failureCount++;
    this.lastFailureTime = Date.now();

    if (this.failureCount >= this.config.failureThreshold) {
      this.state = 'OPEN';
    }
  }

  getState(): 'CLOSED' | 'OPEN' | 'HALF_OPEN' {
    return this.state;
  }

  reset(): void {
    this.state = 'CLOSED';
    this.failureCount = 0;
    this.successCount = 0;
    this.lastFailureTime = undefined;
  }
}