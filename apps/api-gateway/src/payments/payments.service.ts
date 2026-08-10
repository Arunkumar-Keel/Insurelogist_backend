import { Injectable, Logger, OnModuleInit, Inject } from '@nestjs/common';
import type { ClientGrpc } from '@nestjs/microservices';
import { firstValueFrom, Observable } from 'rxjs';

interface InsurelogistServiceGrpc {
  GetPaymentTransaction(data: any): Observable<any>;
}

interface OrchestratorServiceGrpc {
  HandleWebhookCallback(data: any): Observable<any>;
}

@Injectable()
export class PaymentsService implements OnModuleInit {
  private readonly logger = new Logger(PaymentsService.name);
  private insurelogistSvc: InsurelogistServiceGrpc;
  private orchestratorSvc: OrchestratorServiceGrpc;

  constructor(
    @Inject('INSURELOGIST') private readonly insurelogistClient: ClientGrpc,
    @Inject('ORCHESTRATION_SVC') private readonly orchestrationClient: ClientGrpc,
  ) {}

  onModuleInit() {
    this.insurelogistSvc = this.insurelogistClient.getService<InsurelogistServiceGrpc>('InsurelogistService');
    this.orchestratorSvc = this.orchestrationClient.getService<OrchestratorServiceGrpc>('OrchestrationService');
  }

  /**
   * Fetch payment record from DB by refNo.
   * Returns null if not found or on error.
   */
  async getPaymentByRef(refNo: string): Promise<any | null> {
    try {
      const result = await firstValueFrom(
        this.insurelogistSvc.GetPaymentTransaction({ transactionId: refNo }),
      );
      return result?.success && result?.id ? result : null;
    } catch (err) {
      this.logger.warn(`DB lookup failed for refNo ${refNo}: ${err.message}`);
      return null;
    }
  }

  /**
   * Trigger the payment callback workflow as a fallback (fire-and-forget).
   * 
   * Scenarios where this is needed:
   * - Browser redirect arrives BEFORE the server-to-server webhook.
   * - Webhook was never delivered (network failure on insurer side).
   * 
   * If the workflow was already completed (idempotent), orchestrator silently returns success.
   */
  async triggerCallbackWorkflow(insurerCode: string, payload: Record<string, string>): Promise<void> {
    try {
      this.logger.log(
        `Triggering PAYMENT_CALLBACK_WF for insurer: ${insurerCode} | refNo: ${payload.refNo}`,
      );
      await firstValueFrom(
        this.orchestratorSvc.HandleWebhookCallback({
          insurerCode,
          eventType: 'payment',
          payload: JSON.stringify(payload),
        }),
      );
      this.logger.log(`PAYMENT_CALLBACK_WF triggered successfully for refNo: ${payload.refNo}`);
    } catch (err) {
      // Fire-and-forget — do not block the browser redirect on workflow errors
      this.logger.warn(
        `PAYMENT_CALLBACK_WF trigger failed for refNo ${payload.refNo}: ${err.message}`,
      );
    }
  }
}
