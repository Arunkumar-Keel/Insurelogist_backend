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
  policyDocumentUrl?: string;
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
export class UpdateDomainRecordHandler implements OnModuleInit {
  private readonly logger = new Logger(UpdateDomainRecordHandler.name);
  private insurelogistService: any;

  constructor(
    @Inject("INSURELOGIST") private readonly client: microservices.ClientGrpc,
    private readonly prisma: PrismaService,
  ) { }

  onModuleInit() {
    this.insurelogistService = this.client.getService<any>("InsurelogistService");
  }

  /**
   * Execute update domain recording logic (e.g., updating payment or proposal transaction after webhook callback)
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

      const config =
        typeof workflowStep.config === 'string'
          ? JSON.parse(workflowStep.config)
          : workflowStep.config || {};

      const isProposal =
        workflowStep.stepCode?.toLowerCase().includes('proposal') ||
        config.recordType === 'PROPOSAL' ||
        workFlowInput.eventType === 'PROPOSAL' ||
        workFlowInput.entityTypeId === 'proposal';

      if (isProposal) {
        return await this.handleProposalRecord(
          workflowStepInstance,
          workflowStep,
          workFlowInput,
          webhookPayload,
          startTime,
          config
        );
      } else {
        return await this.handlePaymentRecord(
          workflowStepInstance,
          workflowStep,
          workFlowInput,
          webhookPayload,
          startTime
        );
      }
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

  private async handleProposalRecord(
    workflowStepInstance: any,
    workflowStep: any,
    workFlowInput: Record<string, any>,
    webhookPayload: any,
    startTime: number,
    config: Record<string, any> = {},
  ): Promise<any> {
    // 1. Collect candidate identifiers to find the existing proposal transaction.
    // Check orderId and proposal numbers first to match the exact transaction, avoiding creating duplicates.
    const candidateIds = [
      webhookPayload.orderId,
      webhookPayload.proposalNo,
      webhookPayload.proposalNumber,
      webhookPayload.proposalId,
      webhookPayload.proposal_id,
      webhookPayload.referenceNo,
      webhookPayload.refId,
      webhookPayload.policyNo,
      webhookPayload.policyNumber,
      webhookPayload.instanceKey,
      workFlowInput.proposalTransactionId,
      workFlowInput.proposalId,
      workFlowInput.proposal_id,
      workFlowInput.quoteId,
      workFlowInput.quoteNumber,
      workFlowInput.instanceKey,
      workFlowInput.orderId,
      workFlowInput.proposalNumber,
      workFlowInput.proposalNo,
      workFlowInput.payment_id,
      workFlowInput.paymentId,
      workFlowInput.Transaction_ID,
      workFlowInput.policyNumber,
      workFlowInput.policyNo,
      workFlowInput.policyId,
      workFlowInput.transactionId,
      workFlowInput.entityId,
    ].filter(
      (id): id is string =>
        typeof id === "string" &&
        id.trim().length > 0 &&
        id !== "UNKNOWN_ORDER"
    );

    const uniqueCandidates = [...new Set(candidateIds)];

    if (uniqueCandidates.length === 0 && workFlowInput.entityId) {
      uniqueCandidates.push(workFlowInput.entityId);
    }

    if (uniqueCandidates.length === 0) {
      throw new Error("Missing referenceNo/proposalNo/orderId to identify the proposal record");
    }

    this.logger.debug("Searching for existing proposal transaction across candidates", { uniqueCandidates });

    // Query candidates concurrently to minimize latency
    const lookupResults = await Promise.all(
      uniqueCandidates.map(async (candidate) => {
        try {
          const tx = await firstValueFrom<ProposalTransactionResponse>(
            this.insurelogistService.GetProposalTransaction({ transactionId: candidate })
          );
          if (tx && tx.success && tx.id) {
            return { tx, candidate };
          }
        } catch (err: any) {
          this.logger.debug(`Proposal candidate lookup failed for ${candidate}: ${err.message}`);
        }
        return null;
      })
    );

    const match = lookupResults.find((res) => res !== null);
    const existingTx: ProposalTransactionResponse | null = match?.tx || null;
    const matchedCandidate: string | null = match?.candidate || null;

    if (existingTx) {
      this.logger.debug("Found existing proposal transaction", { matchedCandidate, txId: existingTx.id });
    }

    const searchId = matchedCandidate || uniqueCandidates[0];

    // Resolve gProductId and gSubProductId from workFlowInput, existing record, or workflow definition/dictionary
    let gProductId =
      workFlowInput.gProductId ||
      workFlowInput.g_product_id ||
      existingTx?.gProductId;
    let gSubProductId =
      workFlowInput.gSubProductId ||
      workFlowInput.g_sub_product ||
      workFlowInput.subProductId ||
      existingTx?.gSubProductId;

    if (!gProductId || !gSubProductId) {
      try {
        const wfInstanceId = workflowStepInstance?.workflowInstanceId;
        if (wfInstanceId) {
          const wfInstance = await this.prisma.workflowInstance.findUnique({
            where: { id: wfInstanceId },
            include: { workflowDefinition: true },
          });

          if (wfInstance) {
            if (!gProductId) gProductId = wfInstance.workflowDefinition?.gProductId;
            if (!gSubProductId) gSubProductId = wfInstance.workflowDefinition?.gSubProductId;
          }
        }

        if (!gProductId && workflowStep?.workflowDictionaryId) {
          const wfDict = await this.prisma.workflowDictionary.findUnique({
            where: { id: workflowStep.workflowDictionaryId },
            select: { gProductId: true, gSubProductId: true },
          });
          if (wfDict) {
            if (!gProductId) gProductId = wfDict.gProductId;
            if (!gSubProductId) gSubProductId = wfDict.gSubProductId;
          }
        }
      } catch (err: any) {
        this.logger.warn(`Failed to resolve workflow gProductId: ${err.message}`);
      }
    }

    let txId: string;
    const policyNumber =
      (webhookPayload.policyNo && String(webhookPayload.policyNo).trim()) ||
      (webhookPayload.policyNumber && String(webhookPayload.policyNumber).trim()) ||
      (workFlowInput.policyNumber && String(workFlowInput.policyNumber).trim()) ||
      (workFlowInput.policyNo && String(workFlowInput.policyNo).trim()) ||
      (existingTx?.policyNumber && String(existingTx.policyNumber).trim()) ||
      undefined;

    // Preserve existing proposalNumber if already found, rather than overwriting with referenceNo
    const proposalNumber =
      webhookPayload.proposalNo ||
      webhookPayload.proposalNumber ||
      webhookPayload.proposalId ||
      webhookPayload.proposal_id ||
      existingTx?.proposalNumber ||
      workFlowInput.proposalNumber ||
      workFlowInput.proposalNo ||
      workFlowInput.proposalId ||
      workFlowInput.proposal_id ||
      workFlowInput.proposal_no ||
      (webhookPayload.referenceNo && !String(webhookPayload.referenceNo).startsWith('req-') ? webhookPayload.referenceNo : undefined);

    const proposalStatus =
      webhookPayload.status ||
      webhookPayload.proposalStatus ||
      workFlowInput.proposalStatus ||
      existingTx?.proposalStatus ||
      (policyNumber ? 'CONVERTED_TO_POLICY' : 'SUBMITTED');

    const policyDocUrl =
      webhookPayload.policyDocumentUrl ||
      webhookPayload.PolicyUrl ||
      workFlowInput.policyDocumentUrl ||
      workFlowInput.PolicyUrl ||
      existingTx?.policyDocumentUrl;

    if (!existingTx || !existingTx.success || !existingTx.id) {
      this.logger.warn(`No proposal transaction found for ${searchId}. Creating a new record from webhook callback.`);

      const premium = parseFloat(webhookPayload.premiumAmount || webhookPayload.premium || workFlowInput.total_amount || '0');
      const loading = parseFloat(webhookPayload.loadingAmount || webhookPayload.loading || '0');

      const creatorId = await this.resolveCreatorId(workFlowInput, workflowStepInstance, existingTx, searchId);

      const createResult = await firstValueFrom<ProposalTransactionResponse>(
        this.insurelogistService.CreateProposalTransaction({
          entityId: workFlowInput.entityId || workflowStepInstance.workflowInstance?.entityId,
          instanceKey: searchId,
          transactionId: webhookPayload.referenceNo || webhookPayload.refId || webhookPayload.transactionId || workFlowInput.payment_id || workFlowInput.Transaction_ID || searchId,
          orderId: webhookPayload.orderId || workFlowInput.payment_id || searchId,
          proposalNumber,
          policyNumber,
          proposalStatus,
          policyDocumentUrl: policyDocUrl,
          insurerCode: workFlowInput.insurerCode || 'CM',
          gProductId,
          gSubProductId,
          variantId: workFlowInput.variantId || webhookPayload.variantId,
          uwDecision: webhookPayload.uwDecision || (policyNumber ? 'APPROVED' : undefined),
          uwRemarks: webhookPayload.uwRemarks || webhookPayload.statusDescription || workFlowInput.remarks,
          premiumAmount: isNaN(premium) ? 0 : premium,
          loadingAmount: isNaN(loading) ? 0 : loading,
          metadata: this.resolveMetadataFromConfig(
            config,
            workFlowInput,
            workflowStepInstance,
            workflowStep,
          ),
          meta: {
            createdBy: creatorId,
            updatedBy: creatorId,
            authorization: workFlowInput.authToken || workFlowInput.metadata?.authorization || workFlowInput.authorization,
          },
        })
      );

      if (!createResult || !createResult.success || !createResult.id) {
        throw new Error(`Failed to create proposal transaction for searchId: ${searchId}`);
      }
      txId = createResult.id;
      this.logger.log(`Created proposal transaction ${txId} from webhook callback with creator: ${creatorId}`);
    } else {
      txId = existingTx.id;

      let existingMetadata: any = {};
      if (existingTx?.metadata) {
        try {
          existingMetadata =
            typeof existingTx.metadata === 'string'
              ? JSON.parse(existingTx.metadata)
              : existingTx.metadata;
        } catch (e) {
          existingMetadata = { rawMetadata: existingTx.metadata };
        }
      }

      const creatorId = await this.resolveCreatorId(workFlowInput, workflowStepInstance, existingTx, searchId);

      const updatePayload: any = {
        id: txId,
        proposalStatus,
        policyNumber,
        proposalNumber,
        orderId: webhookPayload.orderId || existingTx.orderId,
        transactionId: existingTx.transactionId || webhookPayload.referenceNo || webhookPayload.refId,
        uwDecision: webhookPayload.uwDecision || existingTx.uwDecision || (policyNumber ? 'APPROVED' : undefined),
        uwRemarks: webhookPayload.uwRemarks || webhookPayload.statusDescription || existingTx.uwRemarks,
        metadata: this.resolveMetadataFromConfig(
          config,
          workFlowInput,
          workflowStepInstance,
          workflowStep,
          existingTx,
        ),
        meta: {
          createdBy: creatorId,
          updatedBy: creatorId,
          authorization: workFlowInput.authToken || workFlowInput.metadata?.authorization || workFlowInput.authorization,
        },
      };

      if (gProductId) {
        updatePayload.gProductId = gProductId;
      }
      if (gSubProductId) {
        updatePayload.gSubProductId = gSubProductId;
      }

      if (webhookPayload.policyDocumentUrl || webhookPayload.PolicyUrl || workFlowInput.policyDocumentUrl || workFlowInput.PolicyUrl) {
        updatePayload.policyDocumentUrl = webhookPayload.policyDocumentUrl || webhookPayload.PolicyUrl || workFlowInput.policyDocumentUrl || workFlowInput.PolicyUrl;
      }

      if (webhookPayload.premiumAmount || webhookPayload.premium) {
        const p = parseFloat(webhookPayload.premiumAmount || webhookPayload.premium);
        if (!isNaN(p)) updatePayload.premiumAmount = p;
      }
      if (webhookPayload.loadingAmount || webhookPayload.loading) {
        const l = parseFloat(webhookPayload.loadingAmount || webhookPayload.loading);
        if (!isNaN(l)) updatePayload.loadingAmount = l;
      }

      this.logger.debug("Calling insurelogist-svc:UpdateProposalTransactionStatus", updatePayload);

      const updateResult = await firstValueFrom<ProposalTransactionResponse>(
        this.insurelogistService.UpdateProposalTransactionStatus(updatePayload)
      );

      if (!updateResult || !updateResult.success) {
        throw new Error(updateResult?.message || "Failed to update proposal record in insurelogist-svc");
      }
    }

    this.logger.log("Proposal domain record updated successfully", {
      transactionId: txId,
      proposalStatus,
      policyNumber,
      duration: Date.now() - startTime,
    });

    const finalPolicyNo = policyNumber || (workFlowInput.policyNo && String(workFlowInput.policyNo).trim()) || (workFlowInput.policyNumber && String(workFlowInput.policyNumber).trim()) || undefined;

    const updatedInput = {
      ...workFlowInput,
      proposalTransactionId: txId,
      proposalStatus,
      policyNumber: finalPolicyNo,
      policyNo: finalPolicyNo,
      proposalNumber,
      ...(gProductId ? { gProductId } : {}),
      ...(gSubProductId ? { gSubProductId } : {}),
    };

    return {
      success: true,
      outputData: updatedInput,
      metadata: {
        duration: Date.now() - startTime,
        proposalTransactionId: txId,
        proposalStatus,
        policyNumber: finalPolicyNo,
        policyNo: finalPolicyNo,
        ...(gProductId ? { gProductId } : {}),
        ...(gSubProductId ? { gSubProductId } : {}),
      },
    };
  }

  /**
   * Payment transaction handling
   */
  private async handlePaymentRecord(
    workflowStepInstance: any,
    workflowStep: any,
    workFlowInput: Record<string, any>,
    webhookPayload: any,
    startTime: number
  ): Promise<any> {
    // 1. Collect candidate identifiers to find the existing payment transaction.
    // Check specific transaction/order/ref identifiers first, avoiding generic entityId to prevent matching wrong records.
    const candidateIds = [
      webhookPayload.orderId,
      webhookPayload.refNo,
      webhookPayload.referenceNo,
      webhookPayload.transactionId,
      webhookPayload.referenceId,
      webhookPayload.quoteId,
      workFlowInput.orderId,
      workFlowInput.transactionId,
      workFlowInput.refNo,
      workFlowInput.referenceNo,
    ].filter((id): id is string => typeof id === "string" && id.trim().length > 0 && id !== "UNKNOWN_ORDER");

    const uniqueCandidates = [...new Set(candidateIds)];

    // Fallback to entityId only if no transaction-specific identifier was found at all
    if (uniqueCandidates.length === 0 && workFlowInput.entityId) {
      uniqueCandidates.push(workFlowInput.entityId);
    }

    if (uniqueCandidates.length === 0) {
      throw new Error("Missing orderId/refNo/transactionId to identify the payment record");
    }

    this.logger.debug("Searching for existing payment transaction across candidates", { uniqueCandidates });

    // Query candidates concurrently to minimize latency (O(1) round-trip instead of O(N))
    const lookupResults = await Promise.all(
      uniqueCandidates.map(async (candidate) => {
        try {
          const tx = await firstValueFrom<PaymentTransactionResponse>(
            this.insurelogistService.GetPaymentTransaction({ transactionId: candidate })
          );
          if (tx && tx.success && tx.id) {
            return { tx, candidate };
          }
        } catch (err) {
          this.logger.debug(`Candidate lookup failed for ${candidate}: ${err.message}`);
        }
        return null;
      })
    );

    // Pick the first successful match according to candidate priority order
    const match = lookupResults.find((res) => res !== null);
    const existingTx: PaymentTransactionResponse | null = match?.tx || null;
    const matchedCandidate: string | null = match?.candidate || null;

    if (existingTx) {
      this.logger.debug("Found existing payment transaction", { matchedCandidate, txId: existingTx.id });
    }

    let txId: string;

    if (!existingTx || !existingTx.success || !existingTx.id) {
      // No existing record found — create one from the webhook callback data
      this.logger.warn(`No payment transaction found for [${uniqueCandidates.join(", ")}]. Creating a new record from webhook callback.`);

      const primaryOrderId = webhookPayload.orderId || workFlowInput.orderId || uniqueCandidates[0];
      let rawAmount = parseFloat(webhookPayload.amount || "0");
      if ((isNaN(rawAmount) || rawAmount <= 0) && (workFlowInput.total_amount || workFlowInput.amount)) {
        rawAmount = parseFloat(workFlowInput.total_amount || workFlowInput.amount || "0");
      }
      const amount = isNaN(rawAmount) ? 0 : rawAmount;

      const paymentCreatorId = await this.resolveCreatorId(workFlowInput, workflowStepInstance, null, primaryOrderId);

      const createResult = await firstValueFrom<PaymentTransactionResponse>(
        this.insurelogistService.CreatePaymentTransaction({
          entityId: workFlowInput.entityId || workflowStepInstance.workflowInstance?.entityId,
          instanceKey: webhookPayload.refNo || webhookPayload.referenceNo || primaryOrderId,
          transactionId: primaryOrderId,
          orderId: primaryOrderId,
          workflowInstanceId: workflowStepInstance.workflowInstanceId,
          paymentGateway: workFlowInput.paymentGateway || "EXTERNAL",
          amount,
          currency: webhookPayload.currency || "INR",
          paymentStatus: "INITIATED",
          metadata: JSON.stringify({ createdFromCallback: true, webhookPayload }),
          meta: { createdBy: paymentCreatorId, updatedBy: paymentCreatorId }
        })
      );

      if (!createResult || !createResult.success || !createResult.id) {
        throw new Error(`Failed to create payment transaction for orderId: ${primaryOrderId}`);
      }
      txId = createResult.id;
      this.logger.log(`Created payment transaction ${txId} from webhook callback with creator: ${paymentCreatorId}`);
    } else {
      txId = existingTx.id;
      this.logger.log(`Found existing payment transaction ${txId} matching candidate: ${matchedCandidate}`);
    }

    // 2. Determine new status based on webhook payload
    let newStatus = "SUCCESS"; // default fallback
    const rawStatus = webhookPayload.status || workFlowInput.paymentStatus;
    if (rawStatus) {
      const statusStr = String(rawStatus).toUpperCase();
      if (statusStr === "SUCCESS" || statusStr === "COMPLETED" || statusStr === "CHARGED") newStatus = "SUCCESS";
      else if (
        statusStr === "FAILED" ||
        statusStr === "FAILURE" ||
        statusStr === "AUTHENTICATION_FAILED" ||
        statusStr === "AUTHORIZATION_FAILED" ||
        statusStr === "DECLINED" ||
        statusStr === "JUSPAY_DECLINED" ||
        statusStr.includes("DECLINED")
      ) newStatus = "FAILED";
      else if (statusStr === "CANCELLED" || statusStr === "CANCELED") newStatus = "CANCELLED";
      else if (statusStr === "PENDING" || statusStr === "PENDING_VBV") newStatus = "PENDING";
      else newStatus = statusStr;
    }

    const updateCreatorId = await this.resolveCreatorId(workFlowInput, workflowStepInstance, existingTx, matchedCandidate || txId);

    // 3. Prepare update payload without overwriting valid data with blanks
    const updatePayload: any = {
      id: txId,
      paymentStatus: newStatus,
      bankRefNo: webhookPayload.bankReferenceNo || webhookPayload.bankRefNo || existingTx?.bankRefNo,
      orderId: webhookPayload.orderId || workFlowInput.orderId || existingTx?.orderId,
      transactionId: webhookPayload.orderId || webhookPayload.transactionId || webhookPayload.referenceNo || webhookPayload.refNo || existingTx?.transactionId,
      metadata: JSON.stringify({
        webhookCallbackAt: new Date().toISOString(),
        webhookPayload: webhookPayload
      }),
      meta: {
        createdBy: updateCreatorId,
        updatedBy: updateCreatorId
      }
    };

    if (webhookPayload.amount || workFlowInput.total_amount || workFlowInput.amount) {
      let parsedAmount = parseFloat(webhookPayload.amount || "0");
      if ((isNaN(parsedAmount) || parsedAmount <= 0) && (workFlowInput.total_amount || workFlowInput.amount)) {
        parsedAmount = parseFloat(workFlowInput.total_amount || workFlowInput.amount || "0");
      }
      if (!isNaN(parsedAmount) && parsedAmount > 0) {
        updatePayload.amount = parsedAmount;
      }
    }

    if (webhookPayload.paymentDate) {
      const d = new Date(webhookPayload.paymentDate);
      if (!isNaN(d.getTime())) {
        updatePayload.paymentDate = d.toISOString();
      }
    }

    this.logger.debug("Calling insurelogist-svc:UpdatePaymentTransactionStatus", updatePayload);

    // 4. Update the transaction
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

    const txnRefNo = webhookPayload.TxnReferenceNo || workFlowInput.TxnReferenceNo;
    const updatedInput = {
      ...workFlowInput,
      paymentTransactionId: result.id,
      paymentStatus: result.paymentStatus,
      ...(txnRefNo ? { TxnReferenceNo: txnRefNo } : {}),
    };

    if (txnRefNo && workflowStepInstance.workflowInstanceId) {
      try {
        const inst = await this.prisma.workflowInstance.findUnique({
          where: { id: workflowStepInstance.workflowInstanceId },
          select: { contextData: true },
        });
        if (inst) {
          const curCtx =
            typeof inst.contextData === "string"
              ? JSON.parse(inst.contextData)
              : inst.contextData || {};
          await this.prisma.workflowInstance.update({
            where: { id: workflowStepInstance.workflowInstanceId },
            data: {
              contextData: {
                ...curCtx,
                TxnReferenceNo: txnRefNo,
              },
            },
          });
        }
      } catch (err: any) {
        this.logger.warn(`Failed to store TxnReferenceNo in step workflow instance context: ${err.message}`);
      }
    }

    return {
      success: true,
      outputData: updatedInput,
      metadata: {
        duration: Date.now() - startTime,
        transactionId: result.id,
        paymentStatus: result.paymentStatus,
        ...(txnRefNo ? { TxnReferenceNo: txnRefNo } : {}),
      }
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
    existingTx?: any,
  ): string {
    // 1. If existing proposal transaction already has clean workFlowInPut and no legacy webhookPayload, preserve it
    let existingMetadata: any = null;
    if (existingTx?.metadata) {
      try {
        existingMetadata =
          typeof existingTx.metadata === 'string'
            ? JSON.parse(existingTx.metadata)
            : existingTx.metadata;
      } catch (e) {
        existingMetadata = null;
      }
    }
    if (existingMetadata?.workFlowInPut && !existingMetadata?.webhookPayload) {
      return JSON.stringify(existingMetadata);
    }

    // 2. If config defines a custom metadata object/mapping
    if (config?.metadata && typeof config.metadata === 'object' && !Array.isArray(config.metadata)) {
      const result: Record<string, any> = {};
      for (const [destKey, sourceExpr] of Object.entries(config.metadata)) {
        if (typeof sourceExpr === 'string') {
          const cleanKey = sourceExpr.replace(/[{}]/g, '').trim();
          result[destKey] = this.resolveFieldValue(cleanKey, workFlowInput, workflowStepInstance, config);
        } else {
          result[destKey] = sourceExpr;
        }
      }
      return JSON.stringify(result);
    }

    // 3. Determine metadata keys from config or default to standard proposal structure
    const metadataKeys: string[] =
      Array.isArray(config?.metadataKeys) && config.metadataKeys.length > 0
        ? config.metadataKeys
        : ['workflowCode', 'insurerId', 'workFlowInPut', 'metadata'];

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
      case 'workflowCode':
        return (
          workFlowInput.workflowCode ||
          workFlowInput._rawProposalPayload?.workflowCode ||
          workflowStepInstance?.workflowInstance?.workflowDefinition?.code ||
          'MTOR_PROPOSAL_WF'
        );

      case 'insurerId':
        return (
          workFlowInput.insurerId ||
          workFlowInput.gInsurerId ||
          workFlowInput._rawProposalPayload?.insurerId ||
          workflowStepInstance?.workflowInstance?.iRegistryId ||
          config?.insurerId ||
          ''
        );

      case 'workFlowInPut':
        return this.extractCleanProposalInput(workFlowInput, config);

      case 'metadata':
        return {
          source:
            workFlowInput.metadata?.source ||
            workFlowInput._rawProposalPayload?.metadata?.source ||
            'web',
          channel:
            workFlowInput.metadata?.channel ||
            workFlowInput._rawProposalPayload?.metadata?.channel ||
            'direct',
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

    if (workFlowInput.workFlowInPut && typeof workFlowInput.workFlowInPut === 'object') {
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
      dob: workFlowInput.dob || workFlowInput.customer_dob_input,
      Email: workFlowInput.Email || workFlowInput.email || workFlowInput.email_id,
      mobileNo: workFlowInput.mobileNo || workFlowInput.mobile_no || workFlowInput.phone_no,
      age: workFlowInput.age,
      addressType: workFlowInput.addressType,
      address: workFlowInput.address,
      pincode: workFlowInput.pincode,
      gender: workFlowInput.gender,
      nomineeRelation: workFlowInput.nomineeRelation || workFlowInput.nominee_relationship,
      nomineeDob: workFlowInput.nomineeDob,
      nomineeAge: workFlowInput.nomineeAge,
      nomineeFirstName: workFlowInput.nomineeFirstName || workFlowInput.nominee_name,
      isFinancierDetails: workFlowInput.isFinancierDetails ?? false,
      productCategory: workFlowInput.productCategory || 'motor',
    };

    Object.keys(cleanInput).forEach((key) => {
      if (cleanInput[key] === undefined) {
        delete cleanInput[key];
      }
    });

    return cleanInput;
  }

  private async resolveCreatorId(
    workFlowInput: Record<string, any>,
    workflowStepInstance: any,
    existingTx?: any,
    searchId?: string,
  ): Promise<string> {
    // 1. If existing transaction already has a real user ID (not 'system_webhook' and not 'system'), preserve it!
    if (existingTx?.createdBy && existingTx.createdBy !== 'system_webhook' && existingTx.createdBy !== 'system') {
      return String(existingTx.createdBy);
    }

    // 2. Check workFlowInput
    const inputMeta = workFlowInput?.metadata || workFlowInput?.meta;
    const inputUserId =
      workFlowInput?.userId ||
      inputMeta?.user?.id ||
      inputMeta?.createdBy;
    if (inputUserId && inputUserId !== 'system_webhook' && inputUserId !== 'system') {
      return String(inputUserId);
    }

    // 3. Check current workflowStepInstance's workflowInstance
    const wf = workflowStepInstance?.workflowInstance;
    if (wf?.createdBy && wf.createdBy !== 'system_webhook' && wf.createdBy !== 'system') {
      return String(wf.createdBy);
    }
    if (wf?.startedBy && wf.startedBy !== 'system_webhook' && wf.startedBy !== 'system') {
      return String(wf.startedBy);
    }
    const wfCtx = typeof wf?.contextData === 'string' ? JSON.parse(wf.contextData) : (wf?.contextData || {});
    const wfUserId =
      wfCtx?.userId ||
      wfCtx?.metadata?.user?.id ||
      wfCtx?.metadata?.createdBy;
    if (wfUserId && wfUserId !== 'system_webhook' && wfUserId !== 'system') {
      return String(wfUserId);
    }

    // 4. If this is a webhook callback workflow or prior workflows exist, search prior workflow instances by searchId/entityId
    const candidateId = searchId || workFlowInput?.entityId || wf?.entityId || workFlowInput?.orderId || wf?.instanceKey;
    if (candidateId) {
      try {
        const priorWf = await this.prisma.workflowInstance.findFirst({
          where: {
            OR: [
              { entityId: candidateId },
              { instanceKey: candidateId },
            ],
            createdBy: {
              notIn: ['system', 'system_webhook'],
            },
          },
          orderBy: { createdAt: 'asc' },
          select: { createdBy: true, contextData: true },
        });
        if (priorWf?.createdBy) {
          return String(priorWf.createdBy);
        }
        const priorCtx = typeof priorWf?.contextData === 'string' ? JSON.parse(priorWf.contextData) : (priorWf?.contextData || {});
        const priorUser = priorCtx?.metadata?.user?.id || priorCtx?.metadata?.createdBy || priorCtx?.userId;
        if (priorUser && priorUser !== 'system_webhook' && priorUser !== 'system') {
          return String(priorUser);
        }
      } catch (e) {
        // ignore lookup error
      }
    }

    return existingTx?.createdBy && existingTx.createdBy !== 'system_webhook' ? String(existingTx.createdBy) : 'system';
  }
}

