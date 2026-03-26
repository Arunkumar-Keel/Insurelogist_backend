import { Inject, Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { status } from '@grpc/grpc-js';
import { RpcException } from '@nestjs/microservices';
import type { ClientGrpc } from '@nestjs/microservices';
import { GRPC_REGISTRATIONS } from '../client/grpc-registrations';
import { IExecuteStepRequest, IExecuteStepResponse } from '@app/shared/interfaces/grpc-interface';
// import { IExecuteStepRequest, IExecuteStepResponse } from '@app/shared/interfaces/grpc-interface';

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

interface ServiceState {
  registered: boolean;
  available: boolean;
  retries: number;
  lastError?: string;
}

@Injectable()
export class DynamicGrpcValidationService implements OnModuleInit {
  private readonly logger = new Logger(DynamicGrpcValidationService.name);
  private grpcServices: Map<string, any> = new Map();
  private serviceConfigs: GrpcServiceConfig[] = [];
  private serviceStates: Map<string, ServiceState> = new Map();
  private readonly retryIntervalMs = 30_000; // 30s
  private readonly maxRetries = 10;

  constructor(
    @Inject("MASTER_MANAGEMENT") private readonly masterClient: ClientGrpc,
    @Inject("API_ENGINE") private readonly apiEngineClient: ClientGrpc,
    @Inject("MOTOR_INSURANCE") private readonly motorInsurerClient: ClientGrpc,
    @Inject("ORCHESTRATION_SVC")
    private readonly orchestrationClient: ClientGrpc,
    @Inject("INSURELOGIST") private readonly insurelogistClient: ClientGrpc
  ) {
    this.serviceConfigs = [
      {
        token: "MASTER_MANAGEMENT",
        client: this.masterClient,
        serviceName: "MasterManagementService",
        key: "masters",
      },
      {
        token: "API_ENGINE",
        client: this.apiEngineClient,
        serviceName: "ApiEngineService",
        key: "api_engine",
      },
      {
        token: "MOTOR_INSURANCE",
        client: this.motorInsurerClient,
        serviceName: "MotorInsuranceService",
        key: "motor_insurer",
      },
      {
        token: "ORCHESTRATION_SVC",
        client: this.orchestrationClient,
        serviceName: "OrchestrationService",
        key: "orchestration",
      },
      {
        token: "INSURELOGIST",
        client: this.insurelogistClient,
        serviceName: "InsurelogistService",
        key: "insurelogist",
      },
    ];
  }

  onModuleInit() {
    this.logger.log("Starting gRPC service registration with auto‑retry...");

    this.tryRegisterAll();
    
    setInterval(() => {
      this.tryRegisterAll();
    }, this.retryIntervalMs);
  }

  private tryRegisterAll() {
    this.serviceConfigs.forEach(({ key, client, serviceName }) => {
      this.registerWithRetry(key, client, serviceName);
    });
  }

  private registerWithRetry(
    key: string,
    client: ClientGrpc,
    serviceName: string
  ) {
    const state: ServiceState = this.serviceStates.get(key) ?? {
      registered: false,
      available: false,
      retries: 0,
    };

    if (state.registered && state.available) {
      return;
    }

    try {
      const service = client.getService<any>(serviceName);
      if (!service) {
        throw new Error(`Service ${serviceName} not found on client`);
      }

      this.grpcServices.set(key, service);
      state.registered = true;
      state.available = true;
      state.retries = 0;
      state.lastError = undefined;

      this.logger.log(`${serviceName} registered successfully (key=${key})`);
    } catch (err: any) {
      state.registered = false;
      state.available = false;
      state.retries += 1;
      state.lastError = err?.message ?? String(err);

      if (state.retries <= this.maxRetries) {
        this.logger.warn(
          `Failed to register ${serviceName} (key=${key}), attempt ` +
            `${state.retries}/${this.maxRetries}: ${state.lastError}`
        );
      } else {
        this.logger.error(
          `Giving up registration for ${serviceName} after ` +
            `${state.retries} attempts: ${state.lastError}`
        );
      }
    } finally {
      this.serviceStates.set(key, state);
    }
  }

  private markUnavailable(key: string, message: string) {
    const state: ServiceState = this.serviceStates.get(key) ?? {
      registered: false,
      available: false,
      retries: 0,
    };

    state.registered = false;
    state.available = false;
    state.lastError = message;
    this.serviceStates.set(key, state);

    this.logger.warn(
      `Marking service '${key}' as unavailable due to error: ${message}`
    );
  }

  private resolveKey(serviceName: string): string {
    return serviceName;
  }

  private registerService(
    key: string,
    client: ClientGrpc,
    serviceName: string
  ) {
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
      const msg = err?.message || "";

      if (
        err?.code === status.UNAVAILABLE ||
        msg.includes("ECONNREFUSED") ||
        msg.includes("No connection established")
      ) {
        this.markUnavailable(this.resolveKey(serviceName), msg);
      }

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
      await this.verify(serviceName, methodName, params, "Entity", {
        returnData: false,
      });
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

  /**
   * ========================================
   * ORCHESTRATION-SPECIFIC METHODS
   * ========================================
   */

  /**
   * Execute workflow step via gRPC
   */
  async executeWorkflowStep(
    request: IExecuteStepRequest,
  ): Promise<IExecuteStepResponse> {
    this.logger.debug('Calling orchestration.ExecuteWorkflowStep', {
      stepCode: request.stepCode,
      stepInstanceId: request.stepInstanceId,
    });

    try {
      const response = await this.execute<IExecuteStepResponse>(
        'orchestration',
        'ExecuteWorkflowStep',
        request,
      );

      this.logger.debug('ExecuteWorkflowStep response received', {
        stepCode: request.stepCode,
        success: response.success,
      });

      return response;
    } catch (error) {
      this.logger.error('ExecuteWorkflowStep failed', {
        stepCode: request.stepCode,
        error: error instanceof Error ? error.message : String(error),
      });
      throw error;
    }
  }

  /**
   * Get workflow step status
   */
  async getStepStatus(stepInstanceId: string): Promise<any> {
    this.logger.debug('Calling orchestration.GetStepStatus', {
      stepInstanceId,
    });

    try {
      return await this.execute(
        'orchestration',
        'GetStepStatus',
        { stepInstanceId },
      );
    } catch (error) {
      this.logger.error('GetStepStatus failed', {
        stepInstanceId,
        error: error instanceof Error ? error.message : String(error),
      });
      throw error;
    }
  }

  /**
   * Get workflow status
   */
  async getWorkflowStatus(workflowInstanceId: string): Promise<any> {
    this.logger.debug('Calling orchestration.GetWorkflowStatus', {
      workflowInstanceId,
    });

    try {
      return await this.execute(
        'orchestration',
        'GetWorkflowStatus',
        { workflowInstanceId },
      );
    } catch (error) {
      this.logger.error('GetWorkflowStatus failed', {
        workflowInstanceId,
        error: error instanceof Error ? error.message : String(error),
      });
      throw error;
    }
  }
}