import { Inject, Injectable, OnModuleInit } from '@nestjs/common';
import { status } from '@grpc/grpc-js/build/src';
import { RpcException } from '@nestjs/microservices';
import type { ClientGrpc } from '@nestjs/microservices';

interface VerifyOptions {
  returnData?: boolean;
  customErrorMessage?: string;
}

@Injectable()
export class DynamicGrpcValidationService implements OnModuleInit {
  private grpcServices: Map<string, any> = new Map();

  constructor(
    @Inject('MASTER_MANAGEMENT_PACKAGE') private readonly masterClient: ClientGrpc,
    @Inject('API_ENGINE_PACKAGE') private readonly apiEngineClient: ClientGrpc,
  ) {}

  onModuleInit() {
    this.registerService('masters', this.masterClient, 'MasterManagementService');
    
    this.registerService('api_engine', this.apiEngineClient, 'ApiEngineService');
  }

  /**
   * Register a gRPC service for use
   */
  private registerService(key: string, client: ClientGrpc, serviceName: string) {
    this.grpcServices.set(key, client.getService<any>(serviceName));
  }

  /**
   * Ultra-dynamic verification method
   * @param serviceName - The registered service key (e.g., 'master')
   * @param methodName - The exact gRPC method name (e.g., 'GetInsurerByIplId')
   * @param params - Parameters to pass to the method
   * @param entityDisplayName - Human-readable name for error messages
   * @param options - Verification options
   */
  async verify<T = any>(
    serviceName: string,
    methodName: string,
    params: Record<string, any>,
    entityDisplayName: string,
    options: VerifyOptions = {}
  ): Promise<T | void> {
    const service = this.grpcServices.get(serviceName);

    if (!service) {
      throw new RpcException({
        code: status.INTERNAL,
        message: `gRPC service '${serviceName}' not registered`,
      });
    }

    const method = service[methodName];

    if (!method || typeof method !== 'function') {
      throw new RpcException({
        code: status.INTERNAL,
        message: `Method '${methodName}' not found in service '${serviceName}'`,
      });
    }

    try {
      const result = await method(params).toPromise();

      if (!result) {
        throw new Error('Entity not found');
      }

      return options.returnData ? result : undefined;
    } catch (err) {      
      const errorMessage = 
        options.customErrorMessage || 
        `${entityDisplayName} with ${JSON.stringify(params)} does not exist`;

      throw new RpcException({
        code: status.NOT_FOUND,
        message: errorMessage,
      });
    }
  }

  /**
   * Verify multiple entities in parallel
   */
  async verifyBatch(
    verifications: Array<{
      serviceName: string;
      methodName: string;
      params: Record<string, any>;
      entityDisplayName: string;
      options?: VerifyOptions;
      key?: string; // Optional key to store result
    }>
  ): Promise<Record<string, any>> {
    const results: Record<string, any> = {};

    await Promise.all(
      verifications.map(async (verification) => {
        const { serviceName, methodName, params, entityDisplayName, options, key } = verification;
        
        const result = await this.verify(
          serviceName,
          methodName,
          params,
          entityDisplayName,
          options
        );

        if (options?.returnData && result) {
          const resultKey = key || methodName;
          results[resultKey] = result;
        }
      })
    );

    return results;
  }

  /**
   * Execute any gRPC method without validation
   * Useful for methods that don't follow the verify pattern
   */
  async execute<T = any>(
    serviceName: string,
    methodName: string,
    params: Record<string, any>
  ): Promise<T> {
    const service = this.grpcServices.get(serviceName);

    if (!service) {
      throw new RpcException({
        code: status.INTERNAL,
        message: `gRPC service '${serviceName}' not registered`,
      });
    }

    const method = service[methodName];

    if (!method || typeof method !== 'function') {
      throw new RpcException({
        code: status.INTERNAL,
        message: `Method '${methodName}' not found in service '${serviceName}'`,
      });
    }

    try {
      return await method(params).toPromise();
    } catch (err) {
      throw new RpcException({
        code: status.INTERNAL,
        message: `Error executing ${methodName}: ${err.message}`,
      });
    }
  }

  /**
   * Check if entity exists (returns boolean instead of throwing)
   */
  async exists(
    serviceName: string,
    methodName: string,
    params: Record<string, any>
  ): Promise<boolean> {
    try {
      await this.verify(serviceName, methodName, params, 'Entity', { returnData: false });
      return true;
    } catch {
      return false;
    }
  }

  /**
   * Get gRPC service directly for custom operations
   */
  getService(serviceName: string): any {
    const service = this.grpcServices.get(serviceName);
    
    if (!service) {
      throw new Error(`gRPC service '${serviceName}' not registered`);
    }
    
    return service;
  }
}