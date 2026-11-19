// Changes made for Liberty: strip time component from stored proposal date fields
function formatDateOnly(d: any): string {
  if (!d) return "";
  const str = String(d).trim();
  if (!str) return "";
  const slashMatch = str.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})/);
  if (slashMatch) {
    const dd = slashMatch[1].padStart(2, "0");
    const mm = slashMatch[2].padStart(2, "0");
    const yyyy = slashMatch[3];
    return `${dd}/${mm}/${yyyy}`;
  }
  const dashMatch = str.match(/^(\d{1,2})-(\d{1,2})-(\d{4})/);
  if (dashMatch) {
    const dd = dashMatch[1].padStart(2, "0");
    const mm = dashMatch[2].padStart(2, "0");
    const yyyy = dashMatch[3];
    return `${dd}/${mm}/${yyyy}`;
  }
  const isoMatch = str.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (isoMatch) {
    const yyyy = isoMatch[1];
    const mm = isoMatch[2];
    const dd = isoMatch[3];
    return `${dd}/${mm}/${yyyy}`;
  }
  const parsed = new Date(str);
  if (!isNaN(parsed.getTime())) {
    const dd = String(parsed.getDate()).padStart(2, "0");
    const mm = String(parsed.getMonth() + 1).padStart(2, "0");
    const yyyy = parsed.getFullYear();
    return `${dd}/${mm}/${yyyy}`;
  }
  return str.split("T")[0].split(" ")[0].trim();
}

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
  ) { }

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
      workFlowInput.response?.proposalId ||
      workFlowInput.response?.proposal_id ||
      workFlowInput.response?.enquiryId ||
      workFlowInput.response?.applicationId ||
      workFlowInput.data?.proposalNumber ||
      workFlowInput.data?.proposalNo ||
      workFlowInput.data?.proposalId ||
      workFlowInput.data?.proposal_id ||
      workFlowInput.data?.enquiryId ||
      workFlowInput.data?.applicationId ||
      workFlowInput.proposalNumber ||
      workFlowInput.proposalNo ||
      workFlowInput.proposalId ||
      workFlowInput.proposal_id ||
      workFlowInput.proposal_no ||
      workFlowInput.enquiryId ||
      workFlowInput.applicationId ||
      null;

    // Automatically resolve entityId, gProductId, gSubProductId from workflowInstance / workflowDictionary if not in workFlowInput
    let entityId = workFlowInput.entityId;
    let gProductId =
      workFlowInput.gProductId ||
      workFlowInput.g_product_id ||
      workFlowInput.productId ||
      workFlowInput.product_id ||
      workFlowInput.workFlowInPut?.gProductId ||
      workFlowInput.workFlowInPut?.g_product_id ||
      workFlowInput.workFlowInPut?.productId ||
      workFlowInput.workFlowInPut?.product_id ||
      workFlowInput.workFlowInput?.gProductId ||
      workFlowInput.workFlowInput?.productId ||
      config.gProductId;
    let gSubProductId =
      workFlowInput.gSubProductId ||
      workFlowInput.g_sub_product ||
      workFlowInput.subProductId ||
      workFlowInput.sub_product_id ||
      workFlowInput.workFlowInPut?.gSubProductId ||
      workFlowInput.workFlowInPut?.g_sub_product ||
      workFlowInput.workFlowInPut?.subProductId ||
      workFlowInput.workFlowInPut?.sub_product_id ||
      workFlowInput.workFlowInput?.gSubProductId ||
      workFlowInput.workFlowInput?.subProductId ||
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
        workFlowInput.referenceNo,
      orderId: workFlowInput.orderId || null,
      proposalNumber,
      policyNumber: workFlowInput.policyNumber || workFlowInput.policyNo || null,
      proposalStatus: workFlowInput.proposalStatus || "SUBMITTED",
      insurerCode:
        workFlowInput.insurerCode ||
        config.insurerCode,
      insurerId:
        workFlowInput.insurerId ||
        workFlowInput.gInsurerId ||
        config.insurerId ||
        undefined,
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
      metadata: this.resolveMetadataFromConfig(
        config,
        workFlowInput,
        workflowStepInstance,
        workflowStep,
      ),
      meta: {
        requestId: workFlowInput.requestId,
        correlationId: workFlowInput.correlationId,
        createdBy:
          workFlowInput.userId ||
          workFlowInput.metadata?.createdBy ||
          workFlowInput.metadata?.user?.id ||
          workflowStepInstance.workflowInstance?.createdBy ||
          workflowStepInstance.workflowInstance?.startedBy ||
          "system",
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

  /**
   * Resolves proposal metadata according to workflowStep.config.
   * Supports:
   * - config.metadataKeys: string[] (e.g. ["workflowCode", "insurerId", "workFlowInPut", "metadata"])
   * - config.metadata: object mapping (e.g. { "workflowCode": "...", "insurerId": "..." })
   * - config.proposalFields: string[] (specific fields to pick into workFlowInPut)
   */
  private resolveMetadataFromConfig(
    config: Record<string, any>,
    workFlowInput: Record<string, any>,
    workflowStepInstance: any,
    workflowStep: any,
  ): string {
    // 1. If config defines a custom metadata object/mapping
    if (config?.metadata && typeof config.metadata === "object" && !Array.isArray(config.metadata)) {
      const result: Record<string, any> = {};
      for (const [destKey, sourceExpr] of Object.entries(config.metadata)) {
        if (typeof sourceExpr === "string") {
          const cleanKey = sourceExpr.replace(/[{}]/g, "").trim();
          result[destKey] = this.resolveFieldValue(cleanKey, workFlowInput, workflowStepInstance, config);
        } else {
          result[destKey] = sourceExpr;
        }
      }
      return JSON.stringify(result);
    }

    // 2. Determine metadata keys from config or default to standard proposal structure
    const metadataKeys: string[] =
      Array.isArray(config?.metadataKeys) && config.metadataKeys.length > 0
        ? config.metadataKeys
        : ["workflowCode", "insurerId", "workFlowInPut", "metadata"];

    const result: Record<string, any> = {};

    for (const key of metadataKeys) {
      result[key] = this.resolveFieldValue(key, workFlowInput, workflowStepInstance, config);
    }

    return JSON.stringify(result);
  }

  private resolveFieldValue(
    key: string,
    workFlowInput: Record<string, any>,
    workflowStepInstance: any,
    config?: Record<string, any>,
  ): any {
    switch (key) {
      case "workflowCode":
        return (
          workFlowInput.workflowCode ||
          workFlowInput._rawProposalPayload?.workflowCode ||
          workflowStepInstance?.workflowInstance?.workflowDefinition?.code ||
          "MTOR_PROPOSAL_WF"
        );

      case "insurerId":
        return (
          workFlowInput.insurerId ||
          workFlowInput.gInsurerId ||
          workFlowInput._rawProposalPayload?.insurerId ||
          workflowStepInstance?.workflowInstance?.iRegistryId ||
          config?.insurerId ||
          ""
        );

      case "workFlowInPut":
        return this.extractCleanProposalInput(workFlowInput, config);

      case "metadata":
        return {
          source:
            workFlowInput.metadata?.source ||
            workFlowInput._rawProposalPayload?.metadata?.source ||
            "web",
          channel:
            workFlowInput.metadata?.channel ||
            workFlowInput._rawProposalPayload?.metadata?.channel ||
            "direct",
        };

      default:
        return workFlowInput[key] !== undefined ? workFlowInput[key] : config?.[key];
    }
  }

  private extractCleanProposalInput(
    workFlowInput: Record<string, any>,
    config?: Record<string, any>,
  ): Record<string, any> {
    if (workFlowInput._rawProposalPayload?.workFlowInPut) {
      return workFlowInput._rawProposalPayload.workFlowInPut;
    }

    if (workFlowInput.workFlowInPut && typeof workFlowInput.workFlowInPut === "object") {
      return workFlowInput.workFlowInPut;
    }

    if (Array.isArray(config?.proposalFields) && config.proposalFields.length > 0) {
      const customInput: Record<string, any> = {};
      for (const field of config.proposalFields) {
        if (workFlowInput[field] !== undefined) {
          customInput[field] = workFlowInput[field];
        }
      }
      return customInput;
    }

    const cleanInput: Record<string, any> = {
      entityId: workFlowInput.entityId,
      quoteId: workFlowInput.quoteId || workFlowInput.quoteNumber,
      proposalId: workFlowInput.proposalId || workFlowInput.proposalNumber,
      engineNo: workFlowInput.engineNo || workFlowInput.engine_no,
      chassisNo: workFlowInput.chassisNo || workFlowInput.chassis_no,
      fuelTypeId: workFlowInput.fuelTypeId,
      fuel_type: workFlowInput.fuel_type || workFlowInput.fuelType,
      Title: workFlowInput.Title || workFlowInput.title,
      customerType: workFlowInput.customerType || workFlowInput.Customertype,
      firstName: workFlowInput.firstName || workFlowInput.first_name,
      dob: formatDateOnly(workFlowInput.dob || workFlowInput.customer_dob_input),
      Email: workFlowInput.Email || workFlowInput.email || workFlowInput.email_id,
      mobileNo: workFlowInput.mobileNo || workFlowInput.mobile_no || workFlowInput.phone_no,
      age: workFlowInput.age,
      addressType: workFlowInput.addressType,
      address: workFlowInput.address,
      pincode: workFlowInput.pincode,
      gender: workFlowInput.gender,
      nomineeRelation: workFlowInput.nomineeRelation || workFlowInput.nominee_relationship,
      nomineeDob: formatDateOnly(workFlowInput.nomineeDob),
      nomineeAge: workFlowInput.nomineeAge,
      nomineeFirstName: workFlowInput.nomineeFirstName || workFlowInput.nominee_name,
      isFinancierDetails: workFlowInput.isFinancierDetails ?? false,
      productCategory: workFlowInput.productCategory || "motor",
    };

    Object.keys(cleanInput).forEach((key) => {
      if (cleanInput[key] === undefined) {
        delete cleanInput[key];
      }
    });

    return cleanInput;
  }
}

