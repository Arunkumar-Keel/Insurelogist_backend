import { Inject, Injectable, OnModuleInit, Logger } from '@nestjs/common';
import { status } from '@grpc/grpc-js/build/src';
import { RpcException } from '@nestjs/microservices';
import type { ClientGrpc } from '@nestjs/microservices';

interface VerifyOptions {
  returnData?: boolean;
  customErrorMessage?: string;
}

@Injectable()
export class DynamicGrpcValidationService implements OnModuleInit {
  private readonly logger = new Logger(DynamicGrpcValidationService.name);
  private grpcServices: Map<string, any> = new Map();

  constructor(
    @Inject("MASTER_MANAGEMENT") private readonly masterClient: ClientGrpc,
    @Inject("API_ENGINE") private readonly apiEngineClient: ClientGrpc,
    @Inject("MOTOR_INSURANCE")
    private readonly motorInsurerClient: ClientGrpc
  ) {
    this.logger.log("DynamicGrpcValidationService constructor initialized");
  }

  onModuleInit() {
    this.logger.log("Starting gRPC service registration...");

    // Wrap in setTimeout to make it non-blocking
    setTimeout(() => {
      // Register Master Management Service
      try {
        this.registerService(
          "masters",
          this.masterClient,
          "MasterManagementService"
        );
        this.logger.log("✓ MasterManagementService registered successfully");
      } catch (error) {
        this.logger.warn(
          `⚠ Failed to register MasterManagementService: ${error.message}`
        );
        this.logger.warn("  Master Management Service is unavailable");
      }

      // Register API Engine Service
      try {
        this.registerService(
          "api_engine",
          this.apiEngineClient,
          "ApiEngineService"
        );
        this.logger.log("✓ ApiEngineService registered successfully");
      } catch (error) {
        this.logger.warn(
          `⚠ Failed to register ApiEngineService: ${error.message}`
        );
        this.logger.warn("  API Engine Service is unavailable");
      }

      // Register Motor Insurer Service
      try {
        this.registerService(
          "motor_insurer",
          this.motorInsurerClient,
          "MotorInsuranceService"
        ); // Update service name to match your proto
        this.logger.log("✓ MotorInsurerService registered successfully");
      } catch (error) {
        this.logger.warn(
          `⚠ Failed to register MotorInsurerService: ${error.message}`
        );
        this.logger.warn("  Motor Insurer Service is unavailable");
      }

      // Summary
      const availableServices = Array.from(this.grpcServices.keys());
      if (availableServices.length > 0) {
        this.logger.log(
          `Available gRPC services: ${availableServices.join(", ")}`
        );
      } else {
        this.logger.warn("No gRPC services are currently available");
      }
    }, 0);
  }

  /**
   * Register a gRPC service for use
   */
  private registerService(
    key: string,
    client: ClientGrpc,
    serviceName: string
  ) {
    const service = client.getService<any>(serviceName);
    this.grpcServices.set(key, service);
  }

  /**
   * Ultra-dynamic verification method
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
        code: status.UNAVAILABLE,
        message: `gRPC service '${serviceName}' is not available. Please ensure the service is running.`,
      });
    }

    const method = service[methodName];

    if (!method || typeof method !== "function") {
      throw new RpcException({
        code: status.INTERNAL,
        message: `Method '${methodName}' not found in service '${serviceName}'`,
      });
    }

    try {
      const result = await method(params).toPromise();

      if (!result) {
        throw new Error("Entity not found");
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
      key?: string;
    }>
  ): Promise<Record<string, any>> {
    const results: Record<string, any> = {};

    await Promise.all(
      verifications.map(async (verification) => {
        const {
          serviceName,
          methodName,
          params,
          entityDisplayName,
          options,
          key,
        } = verification;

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
   */
  async execute<T = any>(
    serviceName: string,
    methodName: string,
    params: Record<string, any>
  ): Promise<T> {
    const service = this.grpcServices.get(serviceName);

    if (!service) {
      throw new RpcException({
        code: status.UNAVAILABLE,
        message: `gRPC service '${serviceName}' is not available`,
      });
    }

    const method = service[methodName];

    if (!method || typeof method !== "function") {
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
      await this.verify(serviceName, methodName, params, "Entity", {
        returnData: false,
      });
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
      throw new Error(`gRPC service '${serviceName}' is not available`);
    }

    return service;
  }
}