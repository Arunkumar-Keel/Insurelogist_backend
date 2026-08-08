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
      
      // If webhookPayload is a character-indexed map ({ '0': '{', '1': '"', ... })
      if (
        webhookPayload &&
        typeof webhookPayload === 'object' &&
        !webhookPayload.orderId &&
        !webhookPayload.transactionId &&
        '0' in webhookPayload
      ) {
        try {
          const str = Object.keys(webhookPayload)
            .sort((a, b) => Number(a) - Number(b))
            .map((k) => webhookPayload[k])
            .join('');
          webhookPayload = JSON.parse(str);
        } catch (e) {
          // ignore
        }
      }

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

      // Determine the reference lookup ID from the webhook (refNo in GHI maps to instance_key/transactionId in DB)
      const lookupId =
        webhookPayload?.refNo ||
        webhookPayload?.transactionId ||
        workFlowInput.transactionId ||
        webhookPayload?.orderId ||
        workFlowInput.entityId ||
        workFlowInput.orderId;
      
      if (!lookupId) {
         throw new Error("Missing orderId/transactionId/refNo to identify the payment record");
      }

      this.logger.debug("Fetching existing payment transaction", { lookupId });
      
      // 1. Fetch the transaction from insurelogist-svc using lookupId (searches transactionId/instanceKey/entityId)
      const existingTx = await firstValueFrom<PaymentTransactionResponse>(
        this.insurelogistService.GetPaymentTransaction({ transactionId: lookupId })
      );

      if (!existingTx || !existingTx.success || !existingTx.id) {
        throw new Error(`Failed to find payment transaction with transactionId: ${lookupId}`);
      }

      // 2. Determine new status based on webhook payload
      let newStatus = "SUCCESS"; // default fallback
      if (webhookPayload.status) {
         const statusStr = String(webhookPayload.status).toUpperCase();
         if (statusStr === "SUCCESS" || statusStr === "COMPLETED") newStatus = "SUCCESS";
         else if (statusStr === "FAILED" || statusStr === "FAILURE") newStatus = "FAILED";
         else newStatus = statusStr;
      } else if (workFlowInput.paymentStatus) {
         newStatus = workFlowInput.paymentStatus;
      }

      const updatePayload = {
        id: existingTx.id,
        paymentStatus: newStatus,
        bankRefNo: webhookPayload.bankReferenceNo || webhookPayload.bankRefNo,
        orderId: webhookPayload.orderId || workFlowInput.orderId || existingTx.orderId,
        transactionId: webhookPayload.refNo || webhookPayload.transactionId || existingTx.transactionId,
        amount: webhookPayload.amount ? Number(webhookPayload.amount) : undefined,
        paymentDate: webhookPayload.paymentDate || webhookPayload.paymentDateTime || workFlowInput.paymentDate,
        metadata: JSON.stringify({
          ...JSON.parse(existingTx.metadata || '{}'),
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
