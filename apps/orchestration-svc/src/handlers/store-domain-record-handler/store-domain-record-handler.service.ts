import { Inject, Injectable, Logger, OnModuleInit } from "@nestjs/common";
import * as microservices from "@nestjs/microservices";
import { firstValueFrom } from "rxjs";
import { PrismaService } from "../../prisma/prisma.service";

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

interface ProposalTransactionResponse {
  id: string;
  entityId?: string;
  instanceKey?: string;
  transactionId?: string;
  orderId?: string;
  proposalNumber?: string;
  policyNumber?: string;
  proposalStatus?: string;
  insurerCode?: string;
  gProductId?: string;
  gSubProductId?: string;
  variantId?: string;
  uwDecision?: string;
  uwRemarks?: string;
  premiumAmount?: number;
  loadingAmount?: number;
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
    private readonly prisma: PrismaService,
  ) {}

  onModuleInit() {
    this.insurelogistService = this.client.getService<any>(
      "InsurelogistService",
    );
  }

  /**
   * Execute domain recording logic (persisting payment or proposal transaction)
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

      const isProposal =
        workflowStep.stepCode?.toLowerCase().includes('proposal') ||
        config.recordType === 'PROPOSAL' ||
        workFlowInput.eventType === 'PROPOSAL' ||
        workFlowInput.entityTypeId === 'proposal';

      if (isProposal) {
        return await this.handleStoreProposalRecord(
          workflowStepInstance,
          workflowStep,
          workFlowInput,
          config,
          startTime,
        );
      } else {
        return await this.handleStorePaymentRecord(
          workflowStepInstance,
          workflowStep,
          workFlowInput,
          config,
          startTime,
        );
      }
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

  /**
   * Initial Proposal record logging
   */
  private async handleStoreProposalRecord(
    workflowStepInstance: any,
    workflowStep: any,
    workFlowInput: Record<string, any>,
    config: Record<string, any>,
    startTime: number,
  ): Promise<any> {
    const proposalNumber =
  workFlowInput.response?.proposalNumber ||
  workFlowInput.response?.proposalNo ||
  workFlowInput.data?.proposalNumber ||
  workFlowInput.data?.proposalNo ||
  workFlowInput.proposalNumber ||
  workFlowInput.proposalNo ||
  null;

    // Automatically resolve entityId, gProductId, gSubProductId from workflowInstance / workflowDictionary if not in workFlowInput
    let entityId = workFlowInput.entityId;
    let gProductId =
      workFlowInput.gProductId ||
      workFlowInput.g_product_id ||
      config.gProductId;
    let gSubProductId =
      workFlowInput.gSubProductId ||
      workFlowInput.g_sub_product ||
      workFlowInput.subProductId ||
      config.gSubProductId;

    if (!entityId || !gProductId) {
      try {
        const wfInstanceId = workflowStepInstance.workflowInstanceId;
        if (wfInstanceId) {
          const wfInstance = await this.prisma.workflowInstance.findUnique({
            where: { id: wfInstanceId },
            include: { workflowDefinition: true },
          });

          if (wfInstance) {
            if (!entityId) entityId = wfInstance.entityId;
            if (!gProductId) gProductId = wfInstance.workflowDefinition?.gProductId;
            if (!gSubProductId) gSubProductId = wfInstance.workflowDefinition?.gSubProductId;
          }
        }

        if (!gProductId && workflowStep.workflowDictionaryId) {
          const wfDict = await this.prisma.workflowDictionary.findUnique({
            where: { id: workflowStep.workflowDictionaryId },
            select: { gProductId: true, gSubProductId: true },
          });
          if (wfDict) {
            gProductId = wfDict.gProductId;
            if (!gSubProductId) gSubProductId = wfDict.gSubProductId;
          }
        }
      } catch (err) {
        this.logger.warn(`Failed to resolve workflow entityId/gProductId: ${err.message}`);
      }
    }

    const refId =
      workFlowInput.refId ||
      workFlowInput.response?.refId ||
      workFlowInput.data?.refId;

    const payload = {
      entityId: entityId || null,
      instanceKey:
        proposalNumber ||
        workFlowInput.instanceKey ||
        workFlowInput.proposalId ||
        workFlowInput.quoteId,
        
      transactionId:
        refId ||
        workFlowInput.transactionId ||
        workFlowInput.referenceNo ,
      orderId: workFlowInput.orderId || null,
      proposalNumber,
      policyNumber: workFlowInput.policyNumber || workFlowInput.policyNo || null,
      proposalStatus: workFlowInput.proposalStatus || "SUBMITTED",
      insurerCode:
        workFlowInput.insurerCode ||
        config.insurerCode,
      gProductId: gProductId || null,
      gSubProductId: gSubProductId || null,
      variantId:
        workFlowInput.variantId ||
        config.variantId,
      uwDecision: workFlowInput.uwDecision,
      uwRemarks: workFlowInput.uwRemarks,
      premiumAmount: parseFloat(
        workFlowInput.premiumAmount ||
        workFlowInput.totalPremium ||
        workFlowInput.premium ||
        workFlowInput.amount ||
        "0",
      ),
      loadingAmount: parseFloat(
        workFlowInput.loadingAmount || workFlowInput.loading || "0",
      ),
      metadata: JSON.stringify({
        ...workFlowInput.metadata,
        sourceStep: workflowStep.stepCode,
        proposalDetails:
          workFlowInput.proposalResponse ||
          workFlowInput.proposalData ||
          workFlowInput.apiResponse,
      }),
      meta: {
        requestId: workFlowInput.requestId,
        correlationId: workFlowInput.correlationId,
        createdBy: workFlowInput.userId || "system",
      },
    };

    this.logger.debug(
      "Calling insurelogist-svc:CreateProposalTransaction",
      payload,
    );

    const result = await firstValueFrom<ProposalTransactionResponse>(
      this.insurelogistService.CreateProposalTransaction(payload),
    );

    if (!result || !result.success) {
      throw new Error(
        result?.message ||
          "Failed to create proposal domain record in insurelogist-svc",
      );
    }

    this.logger.log("Proposal domain record created successfully", {
      proposalTransactionId: result.id,
      proposalNumber: result.proposalNumber,
      duration: Date.now() - startTime,
    });

    const updatedInput = {
      ...workFlowInput,
      proposalTransactionId: result.id,
      proposalStatus: result.proposalStatus,
      proposalNumber: result.proposalNumber,
      transactionId: result.transactionId,
      ...(payload.gProductId ? { gProductId: payload.gProductId } : {}),
      ...(payload.gSubProductId ? { gSubProductId: payload.gSubProductId } : {}),
    };

    return {
      success: true,
      outputData: updatedInput,
      metadata: {
        duration: Date.now() - startTime,
        proposalTransactionId: result.id,
        proposalStatus: result.proposalStatus,
        transactionId: result.transactionId,
        ...(payload.gProductId ? { gProductId: payload.gProductId } : {}),
        ...(payload.gSubProductId ? { gSubProductId: payload.gSubProductId } : {}),
      },
    };
  }

  /**
   * Initial Payment record logging
   */
  private async handleStorePaymentRecord(
    workflowStepInstance: any,
    workflowStep: any,
    workFlowInput: Record<string, any>,
    config: Record<string, any>,
    startTime: number,
  ): Promise<any> {
    // Prepare payload for insurelogist-svc
    const payload = {
      entityId:
        workFlowInput.entityId ||
        workflowStepInstance.workflowInstance?.entityId,
      instanceKey:
        workFlowInput.instanceKey ||
        workFlowInput.quoteId ||
        workFlowInput.proposalId,
      transactionId: workFlowInput.transactionId || workFlowInput.orderId || null,
      orderId: workFlowInput.orderId || null,
      workflowInstanceId: workflowStepInstance.workflowInstanceId,
      paymentGateway: workFlowInput.paymentGateway || config.defaultGateway,
      paymentMode: workFlowInput.paymentMode,
      amount: parseFloat(
        workFlowInput.amount || workFlowInput.totalPremium || workFlowInput.premium || "0",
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
  }
}
