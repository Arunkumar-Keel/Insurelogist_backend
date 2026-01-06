import { Inject, Injectable, OnModuleInit } from '@nestjs/common';
import { status } from '@grpc/grpc-js';
import { RpcException } from '@nestjs/microservices';
import type { ClientGrpc } from '@nestjs/microservices';
import { GRPC_REGISTRATIONS } from '../client/grpc-registrations';

interface VerifyOptions {
  returnData?: boolean;
  customErrorMessage?: string;
}

interface GrpcServiceConfig {
  token: string;
  client: ClientGrpc;
  serviceName: string;
  key: string;
}

@Injectable()
export class DynamicGrpcValidationService implements OnModuleInit {
  private grpcServices: Map<string, any> = new Map();
  private serviceConfigs: GrpcServiceConfig[] = [];

  constructor(
    @Inject("MASTER_MANAGEMENT") private readonly masterClient: ClientGrpc,
    @Inject("API_ENGINE") private readonly apiEngineClient: ClientGrpc,
    @Inject("MOTOR_INSURANCE") private readonly motorInsurerClient: ClientGrpc,
    @Inject("ORCHESTRATION_SVC") private readonly orchestrationClient: ClientGrpc,
    @Inject("INSURELOGIST") private readonly insurelogistClient: ClientGrpc
  ) {
    this.serviceConfigs = [
      { token: "MASTER_MANAGEMENT", client: this.masterClient, serviceName: "MasterManagementService", key: "masters" },
      { token: "API_ENGINE", client: this.apiEngineClient, serviceName: "ApiEngineService", key: "api_engine" },
      { token: "MOTOR_INSURANCE", client: this.motorInsurerClient, serviceName: "MotorInsuranceService", key: "motor_insurer" },
      { token: "ORCHESTRATION_SVC", client: this.orchestrationClient, serviceName: "OrchestrationService", key: "orchestration" },
      { token: "INSURELOGIST", client: this.insurelogistClient, serviceName: "InsurelogistService", key: "insurelogist" },
    ];
  }

  onModuleInit() {
    this.serviceConfigs.forEach(({ key, client, serviceName }) => {
      try {
        this.registerService(key, client, serviceName);
      } catch {}
    });
  }

  private registerService(key: string, client: ClientGrpc, serviceName: string) {
    const service = client.getService<any>(serviceName);
    this.grpcServices.set(key, service);
  }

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
        const { serviceName, methodName, params, entityDisplayName, options, key } = verification;

        const result = await this.verify(serviceName, methodName, params, entityDisplayName, options);

        if (options?.returnData && result) {
          results[key || methodName] = result;
        }
      })
    );

    return results;
  }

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

  async exists(
    serviceName: string,
    methodName: string,
    params: Record<string, any>
  ): Promise<boolean> {
    try {
      await this.verify(serviceName, methodName, params, "Entity", { returnData: false });
      return true;
    } catch {
      return false;
    }
  }

  getService(serviceName: string): any {
    const service = this.grpcServices.get(serviceName);

    if (!service) {
      throw new Error(`gRPC service '${serviceName}' is not available`);
    }

    return service;
  }

  getAvailableServices(): string[] {
    return Array.from(this.grpcServices.keys());
  }

  isServiceAvailable(serviceName: string): boolean {
    return this.grpcServices.has(serviceName);
  }
}