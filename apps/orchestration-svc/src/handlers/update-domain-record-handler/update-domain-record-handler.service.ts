import { Inject, Injectable, Logger, OnModuleInit } from "@nestjs/common";
import * as microservices from "@nestjs/microservices";
import { firstValueFrom } from "rxjs";

interface PaymentTransactionResponse {
  id: string;
  entityId?: string;
  instanceKey?: string;
  transactionId?: string;
  orderId?: string;
  bankRefNo?: string;
  workflowInstanceId?: string;
  paymentGateway?: string;
  paymentMode?: string;
  amount?: number;
  currency?: string;
  paymentStatus?: string;
  paymentDate?: string;
  metadata?: string;
  createdAt: string;
  updatedAt: string;
  success: boolean;
  message: string;
}

@Injectable()
export class UpdateDomainRecordHandler implements OnModuleInit {
  private readonly logger = new Logger(UpdateDomainRecordHandler.name);
  private insurelogistService: any;

  constructor(
    @Inject("INSURELOGIST") private readonly client: microservices.ClientGrpc
  ) { }

  onModuleInit() {
    this.insurelogistService = this.client.getService<any>("InsurelogistService");
  }

  /**
   * Execute update domain recording logic (e.g., updating payment transaction after webhook callback)
   */
  async execute(
    workflowStepInstance: any,
    workflowStep: any,
    workFlowInput: Record<string, any>
  ): Promise<any> {
    const startTime = Date.now();
    try {
      this.logger.log(`Executing UPDATE_DOMAIN_RECORD for step: ${workflowStep.stepCode}`, {
        stepInstanceId: workflowStepInstance.id,
      });

      // The webhook payload is usually inside webhookPayload
      let webhookPayload = workFlowInput.webhookPayload || workFlowInput;
      if (typeof webhookPayload === 'string') {
        try {
          webhookPayload = JSON.parse(webhookPayload);
        } catch (e) {
          // ignore
        }
      }
      
      this.logger.debug("Inside UPDATE_DOMAIN_RECORD", {
        workFlowInput,
        webhookPayload
      });

      // Determine the reference ID from the webhook
      const orderId = workFlowInput.entityId || webhookPayload.orderId || webhookPayload.referenceId || webhookPayload.transactionId || workFlowInput.orderId || workFlowInput.transactionId;
      
      if (!orderId) {
         throw new Error("Missing orderId/transactionId to identify the payment record");
      }

      this.logger.debug("Fetching existing payment transaction by orderId/transactionId", { orderId });
      
      // 1. Fetch the transaction ID from insurelogist-svc using the orderId (which maps to transactionId in DB)
      const existingTx = await firstValueFrom<PaymentTransactionResponse>(
        this.insurelogistService.GetPaymentTransaction({ transactionId: orderId })
      );

      let txId: string;

      if (!existingTx || !existingTx.success || !existingTx.id) {
        // No existing record found — create one from the webhook callback data
        this.logger.warn(`No payment transaction found for ${orderId}. Creating a new record from webhook callback.`);

        const amount = parseFloat(webhookPayload.amount || webhookPayload.bankRefNo || '0');
        const createResult = await firstValueFrom<PaymentTransactionResponse>(
          this.insurelogistService.CreatePaymentTransaction({
            entityId: workFlowInput.entityId || workflowStepInstance.workflowInstance?.entityId,
            transactionId: orderId,
            orderId: orderId,
            workflowInstanceId: workflowStepInstance.workflowInstanceId,
            paymentGateway: workFlowInput.paymentGateway || 'EXTERNAL',
            amount: isNaN(amount) ? 0 : amount,
            currency: 'INR',
            paymentStatus: 'INITIATED',
            metadata: JSON.stringify({ createdFromCallback: true, webhookPayload }),
            meta: { createdBy: 'system_webhook' }
          })
        );

        if (!createResult || !createResult.success || !createResult.id) {
          throw new Error(`Failed to create payment transaction for orderId: ${orderId}`);
        }
        txId = createResult.id;
        this.logger.log(`Created payment transaction ${txId} from webhook callback`);
      } else {
        txId = existingTx.id;
      }

      // 2. Determine new status based on webhook payload
      let newStatus = "SUCCESS"; // default fallback
      const rawStatus = webhookPayload.status || workFlowInput.paymentStatus;
      if (rawStatus) {
         const statusStr = String(rawStatus).toUpperCase();
         if (statusStr === "SUCCESS" || statusStr === "COMPLETED") newStatus = "SUCCESS";
         else if (statusStr === "FAILED" || statusStr === "FAILURE") newStatus = "FAILURE";
         else if (statusStr === "CANCELLED" || statusStr === "CANCELED") newStatus = "CANCELLED";
         else if (statusStr === "PENDING") newStatus = "PENDING";
         else newStatus = statusStr;
      }


      const updatePayload = {
        id: txId,
        paymentStatus: newStatus,
        bankRefNo: webhookPayload.bankReferenceNo || webhookPayload.bankRefNo,
        metadata: JSON.stringify({
          ...(existingTx?.metadata ? JSON.parse(existingTx.metadata) : {}),
          webhookCallbackAt: new Date().toISOString(),
          webhookPayload: webhookPayload
        }),
        meta: {
          createdBy: 'system_webhook'
        }
      };

      this.logger.debug("Calling insurelogist-svc:UpdatePaymentTransactionStatus", updatePayload);

      // 3. Update the transaction
      const result = await firstValueFrom<PaymentTransactionResponse>(
        this.insurelogistService.UpdatePaymentTransactionStatus(updatePayload)
      );

      if (!result || !result.success) {
        throw new Error(result?.message || "Failed to update domain record in insurelogist-svc");
      }

      this.logger.log("Domain record updated successfully", {
        transactionId: result.id,
        newStatus: result.paymentStatus,
        duration: Date.now() - startTime
      });

      const updatedInput = {
        ...workFlowInput,
        paymentTransactionId: result.id,
        paymentStatus: result.paymentStatus
      };

      return {
        success: true,
        outputData: updatedInput,
        metadata: {
          duration: Date.now() - startTime,
          transactionId: result.id,
          paymentStatus: result.paymentStatus
        }
      };

    } catch (error) {
      this.logger.error("Update Domain recording failed", {
        stepCode: workflowStep.stepCode,
        error: error.message,
        stack: error.stack
      });

      return {
        success: false,
        error: {
          code: "UPDATE_DOMAIN_RECORD_ERROR",
          message: error.message
        }
      };
    }
  }
}
