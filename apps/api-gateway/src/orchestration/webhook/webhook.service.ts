import { Inject, Injectable, Logger, OnModuleInit, UnauthorizedException } from '@nestjs/common';
import type { ClientGrpc } from '@nestjs/microservices';
import { firstValueFrom, Observable } from 'rxjs';

interface OrchestratorServiceGrpc {
  HandleWebhookAuthentication(data: any): Observable<any>;
  HandleWebhookCallback(data: any): Observable<any>;
}

@Injectable()
export class WebhookService implements OnModuleInit {
  private readonly logger = new Logger(WebhookService.name);
  private grpcService: OrchestratorServiceGrpc;

  constructor(
    @Inject('ORCHESTRATION_SVC') private readonly client: ClientGrpc,
  ) {}

  onModuleInit() {
    this.grpcService = this.client.getService<OrchestratorServiceGrpc>('OrchestrationService');
  }

  /**
   * Delegates authentication to Orchestration Service via gRPC.
   * Orchestration service handles decoding, dynamic config fetching from api-engine,
   * and credential validation.
   */
  async authenticateProvider(insurerCode: string, payload: any): Promise<any> {
    this.logger.log(`Forwarding webhook authentication for provider: ${insurerCode} to orchestration-svc`);

    try {
      const response = await firstValueFrom(
        this.grpcService.HandleWebhookAuthentication({
          insurerCode,
          payload: JSON.stringify(payload),
        }),
      );

      if (!response.success) {
        this.logger.warn(`Orchestration Auth failed for ${insurerCode}: ${response.message}`);
        throw new UnauthorizedException(response.message);
      }

      const decodedData = response.data ? JSON.parse(response.data) : {};
      this.logger.debug(`Authentication successful for ${insurerCode} via orchestration-svc`);
      
      return decodedData;
    } catch (error) {
      if (error instanceof UnauthorizedException) throw error;
      this.logger.error(`Failed to authenticate via orchestration-svc: ${error.message}`);
      throw new UnauthorizedException('Authentication service unavailable or returned error');
    }
  }

  /**
   * Delegates callback handling to Orchestration Service via gRPC.
   */
  async handleCallback(insurerCode: string, payload: any, eventType?: string): Promise<any> {
    this.logger.log(`Forwarding webhook callback for provider: ${insurerCode} [${eventType}] to orchestration-svc`);

    try {
      const response = await firstValueFrom(
        this.grpcService.HandleWebhookCallback({
          insurerCode,
          payload: JSON.stringify(payload),
          eventType
        }),
      );

      const decodedData = response.data ? JSON.parse(response.data) : {};

      if (!response.success) {
        this.logger.error(
          `Orchestration Callback handling failed for ${insurerCode}: ${response.message} | data=${JSON.stringify(decodedData)}`,
        );
        return {
          success: false,
          message: response.message,
          data: decodedData,
        };
      }

      this.logger.log(
        `Orchestration Callback handled for ${insurerCode} [${eventType}] | data=${JSON.stringify(decodedData)}`,
      );

      return { 
        success: response.success,
        message: response.message,
        data: decodedData 
      };
    } catch (error) {
      this.logger.error(`Failed to process callback via orchestration-svc: ${error.message}`);
      return { 
        responseCode: "500", 
        responseMessage: 'Failed to process webhook via orchestration service', 
        error: error.message 
      };
    }
  }
}
