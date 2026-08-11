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
export class StoreDomainRecordHandler implements OnModuleInit {
  private readonly logger = new Logger(StoreDomainRecordHandler.name);
  private insurelogistService: any;

  constructor(
    @Inject("INSURELOGIST") private readonly client: microservices.ClientGrpc,
  ) {}

  onModuleInit() {
    this.insurelogistService = this.client.getService<any>(
      "InsurelogistService",
    );
  }

  /**
   * Execute domain recording logic (e.g., persisting payment transaction before prep context)
   */
  async execute(
    workflowStepInstance: any,
    workflowStep: any,
    workFlowInput: Record<string, any>,
  ): Promise<any> {
    const startTime = Date.now();
    try {
      this.logger.log(
        `Executing STORE_DOMAIN_RECORD for step: ${workflowStep.stepCode}`,
        {
          stepInstanceId: workflowStepInstance.id,
        },
      );

      const config =
        typeof workflowStep.config === "string"
          ? JSON.parse(workflowStep.config)
          : workflowStep.config || {};

      // Prepare payload for insurelogist-svc
      const payload = {
        entityId:
          workFlowInput.entityId ||
          workflowStepInstance.workflowInstance?.entityId,
        instanceKey:
          workFlowInput.instanceKey ||
          workFlowInput.quoteId ||
          workFlowInput.proposalId,
        transactionId: workFlowInput.transactionId,
        orderId: workFlowInput.orderId || null,
        workflowInstanceId: workflowStepInstance.workflowInstanceId,
        paymentGateway: workFlowInput.paymentGateway || config.defaultGateway,
        paymentMode: workFlowInput.paymentMode,
        amount: parseFloat(
          workFlowInput.amount || workFlowInput.premium || "0",
        ),
        currency: workFlowInput.currency || "INR",
        paymentStatus: workFlowInput.paymentStatus || "INITIATED",
        metadata: JSON.stringify({
          ...workFlowInput.metadata,
          sourceStep: workflowStep.stepCode,
          ip: workFlowInput.ip,
        }),
        meta: {
          requestId: workFlowInput.requestId,
          correlationId: workFlowInput.correlationId,
          createdBy: workFlowInput.userId || "system",
        },
      };

      this.logger.debug(
        "Calling insurelogist-svc:CreatePaymentTransaction",
        payload,
      );

      const result = await firstValueFrom<PaymentTransactionResponse>(
        this.insurelogistService.CreatePaymentTransaction(payload),
      );

      if (!result || !result.success) {
        throw new Error(
          result?.message ||
            "Failed to create domain record in insurelogist-svc",
        );
      }

      this.logger.log("Domain record created successfully", {
        transactionId: result.id,
        duration: Date.now() - startTime,
      });

      // Augment workFlowInput with the new transaction ID if needed
      const updatedInput = {
        ...workFlowInput,
        paymentTransactionId: result.id,
        paymentStatus: result.paymentStatus,
      };

      return {
        success: true,
        outputData: updatedInput,
        metadata: {
          duration: Date.now() - startTime,
          transactionId: result.id,
        },
      };
    } catch (error) {
      this.logger.error("Domain recording failed", {
        stepCode: workflowStep.stepCode,
        error: error.message,
        stack: error.stack,
      });

      return {
        success: false,
        error: {
          code: "STORE_DOMAIN_RECORD_ERROR",
          message: error.message,
        },
      };
    }
  }
}
