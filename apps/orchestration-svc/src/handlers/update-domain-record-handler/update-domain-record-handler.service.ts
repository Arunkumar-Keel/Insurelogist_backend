// Changes made for Liberty: strip time component from updated proposal date fields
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
      webhookPayload.applicationId,
      webhookPayload.application_id,
      webhookPayload.enquiryId,
      webhookPayload.referenceNo,
      webhookPayload.refId,
      webhookPayload.policyNo,
      webhookPayload.policyNumber,
      webhookPayload.instanceKey,
      workFlowInput.proposalTransactionId,
      workFlowInput.proposalId,
      workFlowInput.proposal_id,
      workFlowInput.applicationId,
      workFlowInput.application_id,
      workFlowInput.enquiryId,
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
      workFlowInput.workFlowInPut?.gProductId ||
      workFlowInput.workFlowInPut?.g_product_id ||
      workFlowInput.workFlowInput?.gProductId ||
      existingTx?.gProductId;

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

        if ((!gProductId || !gSubProductId) && workflowStep?.workflowDictionaryId) {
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
      webhookPayload.enquiryId ||
      webhookPayload.applicationId ||
      webhookPayload.application_id ||
      existingTx?.proposalNumber ||
      workFlowInput.proposalNumber ||
      workFlowInput.proposalNo ||
      workFlowInput.proposalId ||
      workFlowInput.proposal_id ||
      workFlowInput.proposal_no ||
      workFlowInput.enquiryId ||
      workFlowInput.applicationId ||
      workFlowInput.application_id ||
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

    const resolvedInsurerCode =
      workFlowInput.insurerCode ||
      config.insurerCode ||
      workFlowInput.companyCode ||
      undefined;

    const resolvedInsurerId =
      workFlowInput.insurerId ||
      workFlowInput.gInsurerId ||
      config.insurerId ||
      undefined;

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
          insurerCode: resolvedInsurerCode,
          insurerId: resolvedInsurerId,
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
        ...(resolvedInsurerCode ? { insurerCode: resolvedInsurerCode } : {}),
        ...(resolvedInsurerId ? { insurerId: resolvedInsurerId } : {}),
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
      webhookPayload.transactionNumber,
      webhookPayload.transactionNo,
      webhookPayload.Transaction_ID,
      webhookPayload.merchantTxnNo,
      webhookPayload.target,
      webhookPayload.referenceId,
      webhookPayload.quoteId,
      webhookPayload["quote/proposalId"],
      webhookPayload.entityId,
      workFlowInput.orderId,
      workFlowInput.transactionId,
      workFlowInput.transactionNumber,
      workFlowInput.transactionNo,
      workFlowInput.Transaction_ID,
      workFlowInput.refNo,
      workFlowInput.referenceNo,
      workFlowInput.merchantTxnNo,
      workFlowInput.entityId,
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
            this.insurelogistService.GetPaymentTransaction({ id: "", transactionId: candidate })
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
    let match = lookupResults.find((res) => res !== null);
    let existingTx: PaymentTransactionResponse | null = match?.tx || null;
    let matchedCandidate: string | null = match?.candidate || null;

    // Fallback: If not found and identifier is from a gateway (e.g. GoDigit '01_DI...') where only transactionNumber was returned,
    // match against the most recent INITIATED transaction to prevent creating a duplicate row.
    if (!existingTx || !existingTx.id) {
      const isGatewayTxNum = uniqueCandidates.some(
        (c) => typeof c === "string" && (c.startsWith("01_") || c.includes("_TEST")),
      );
      if (isGatewayTxNum) {
        try {
          const fallbackTx = await firstValueFrom<PaymentTransactionResponse>(
            this.insurelogistService.GetPaymentTransaction({ id: "", transactionId: "INITIATED_FALLBACK" }),
          );
          if (fallbackTx && fallbackTx.success && fallbackTx.id) {
            existingTx = fallbackTx;
            matchedCandidate = "INITIATED_FALLBACK";
            this.logger.log(`Matched recent INITIATED payment transaction ${existingTx.id} for gateway transaction number: ${uniqueCandidates[0]}`);
          }
        } catch (fallbackErr: any) {
          this.logger.warn(`Fallback GetPaymentTransaction failed: ${fallbackErr.message}`);
        }
      }
    }

    if (existingTx) {
      this.logger.debug("Found existing payment transaction", { matchedCandidate, txId: existingTx.id });
    }

    let txId: string;

    if (!existingTx || !existingTx.success || !existingTx.id) {
      // No existing record found — create one from the webhook callback data
      this.logger.warn(`No payment transaction found for [${uniqueCandidates.join(", ")}]. Creating a new record from webhook callback.`);

      const primaryOrderId =
        webhookPayload.orderId ||
        workFlowInput.orderId ||
        webhookPayload.transactionNumber ||
        webhookPayload.transactionId ||
        webhookPayload.Transaction_ID ||
        uniqueCandidates[0];
      let rawAmount = parseFloat(webhookPayload.amount || "0");
      if ((isNaN(rawAmount) || rawAmount <= 0) && (workFlowInput.total_amount || workFlowInput.amount || webhookPayload.premium)) {
        rawAmount = parseFloat(workFlowInput.total_amount || workFlowInput.amount || webhookPayload.premium || "0");
      }
      const amount = isNaN(rawAmount) ? 0 : rawAmount;

      const paymentCreatorId = await this.resolveCreatorId(workFlowInput, workflowStepInstance, null, primaryOrderId);

      let resolvedEntityId =
        workFlowInput.entityId ||
        webhookPayload.entityId ||
        workflowStepInstance.workflowInstance?.entityId;

      if (!resolvedEntityId && primaryOrderId && primaryOrderId !== "UNKNOWN_ORDER") {
        try {
          const proposalTx: any = await firstValueFrom(
            this.insurelogistService.GetProposalTransaction({ transactionId: primaryOrderId })
          );
          if (proposalTx?.entityId) {
            resolvedEntityId = proposalTx.entityId;
          }
        } catch (err) {
          this.logger.debug(`Proposal lookup for entityId fallback failed (${primaryOrderId}): ${err.message}`);
        }
      }

      const callbackMetadata = {
        createdFromCallback: true,
        webhookPayload,
        insurerId: workFlowInput.insurerId,
        insurerCode: workFlowInput.insurerCode,
        policyNo: webhookPayload.PolicyNo || webhookPayload.policyNo || webhookPayload.policyNumber,
        paymentLink: webhookPayload.paymentLink,
      };

      const createResult = await firstValueFrom<PaymentTransactionResponse>(
        this.insurelogistService.CreatePaymentTransaction({
          entityId: resolvedEntityId,
          instanceKey: webhookPayload.refNo || webhookPayload.referenceNo || webhookPayload.transactionNumber || primaryOrderId,
          transactionId: webhookPayload.transactionNumber || webhookPayload.transactionId || webhookPayload.Transaction_ID || primaryOrderId,
          orderId: primaryOrderId,
          workflowInstanceId: workflowStepInstance.workflowInstanceId,
          paymentGateway: workFlowInput.paymentGateway || "EXTERNAL",
          amount,
          currency: webhookPayload.currency || "INR",
          paymentStatus: "INITIATED",
          metadata: JSON.stringify(callbackMetadata),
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
      if (
        statusStr === "SUCCESS" ||
        statusStr === "COMPLETED" ||
        statusStr === "CHARGED" ||
        statusStr === "0300" ||
        statusStr === "300"
      ) newStatus = "SUCCESS";
      else if (
        statusStr === "FAILED" ||
        statusStr === "FAILURE" ||
        statusStr === "AUTHENTICATION_FAILED" ||
        statusStr === "AUTHORIZATION_FAILED" ||
        statusStr === "DECLINED" ||
        statusStr === "JUSPAY_DECLINED" ||
        statusStr.includes("DECLINED") ||
        statusStr.includes("FAIL")
      ) newStatus = "FAILURE";
      else if (statusStr === "CANCELLED" || statusStr === "CANCELED") newStatus = "CANCELLED";
      else if (statusStr === "PENDING" || statusStr === "PENDING_VBV") newStatus = "PENDING";
      else newStatus = statusStr;
    }

    const updateCreatorId = await this.resolveCreatorId(workFlowInput, workflowStepInstance, existingTx, matchedCandidate || txId);

    // 3. Prepare update payload without overwriting valid data with blanks
    let existingMeta: any = {};
    if (existingTx?.metadata) {
      try {
        existingMeta = typeof existingTx.metadata === "string" ? JSON.parse(existingTx.metadata) : existingTx.metadata;
      } catch (e) {
        existingMeta = {};
      }
    }

    const updatedMetadata = {
      ...existingMeta,
      webhookCallbackAt: new Date().toISOString(),
      webhookPayload: webhookPayload,
      insurerId: workFlowInput.insurerId || existingMeta.insurerId,
      insurerCode: workFlowInput.insurerCode || existingMeta.insurerCode,
      policyNo: webhookPayload.PolicyNo || webhookPayload.policyNo || webhookPayload.policyNumber || existingMeta.policyNo,
      paymentLink: webhookPayload.paymentLink || existingMeta.paymentLink,
    };

    const updatePayload: any = {
      id: txId,
      paymentStatus: newStatus,
      bankRefNo: webhookPayload.bankReferenceNo || webhookPayload.bankRefNo || existingTx?.bankRefNo,
      orderId: webhookPayload.orderId || workFlowInput.orderId || existingTx?.orderId,
      transactionId:
        webhookPayload.transactionNumber ||
        webhookPayload.transactionNo ||
        webhookPayload.Transaction_ID ||
        webhookPayload.orderId ||
        webhookPayload.transactionId ||
        webhookPayload.referenceNo ||
        webhookPayload.refNo ||
        existingTx?.transactionId,
      metadata: JSON.stringify(updatedMetadata),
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

  /**
   * Automatically persist payment transaction to payment_transactions table
   * when a payment workflow finishes (e.g. MTOR_PYMT_WF / HLTH_PYMT_WF).
   * Sets status to INITIATED so that a DB record exists before callback.
   */
  async savePaymentFromWorkflow(
    workflowInstance: any,
    request: any,
    outputData: any,
  ): Promise<void> {
    try {
      if (!outputData && !workflowInstance) return;

      const wfInput = request?.workFlowInPut || {};
      const wfCode = String(
        request?.workflowCode ||
        workflowInstance?.workflowDefinition?.code ||
        "",
      ).toUpperCase();

      // NEVER persist payment transactions on callback workflows
      if (wfCode.includes("CALLBACK") || wfCode.includes("KYC")) {
        return;
      }

      // Extract payment details from outputData (MUST have an actual paymentLink)
      let paymentData: any = null;
      let paymentLink: string | null = null;

      if (outputData && typeof outputData === "object") {
        const directLink =
          outputData.paymentLink ||
          outputData.payment_link ||
          outputData.paymentUrl ||
          outputData.responsedetail?.url;
        if (directLink) {
          paymentLink = directLink;
          paymentData = outputData;
        } else {
          for (const key of Object.keys(outputData)) {
            const stepVal = outputData[key];
            const nestedLink =
              stepVal && typeof stepVal === "object"
                ? stepVal.paymentLink ||
                  stepVal.payment_link ||
                  stepVal.paymentUrl ||
                  stepVal.responsedetail?.url
                : null;
            if (nestedLink) {
              paymentLink = nestedLink;
              paymentData = { ...stepVal, ...outputData };
              break;
            }
          }
        }
      }

      // If no payment link was generated, this is NOT a payment initiation step
      if (!paymentLink || !paymentData) {
        return;
      }

      const mergedData = { ...wfInput, ...outputData, ...(paymentData || {}) };

      const orderId =
        mergedData.orderId ||
        mergedData["quote/proposalId"] ||
        mergedData.quoteId ||
        mergedData.requestReference ||
        mergedData.PolicyNo ||
        workflowInstance?.instanceKey ||
        workflowInstance?.entityId;

      const transactionId =
        mergedData.Transaction_ID ||
        mergedData.digitPaymentId ||
        mergedData.transactionId ||
        mergedData.target ||
        mergedData.transactionNumber ||
        orderId;

      if (!orderId && !transactionId) {
        this.logger.debug("No orderId or transactionId found to save payment transaction");
        return;
      }

      const entityId =
        workflowInstance?.entityId ||
        request?.entityId ||
        mergedData.entityId;

      let rawAmount = parseFloat(
        mergedData.premium ||
        mergedData.amount ||
        mergedData.total_amount ||
        "0",
      );
      const amount = isNaN(rawAmount) ? 0 : rawAmount;

      const policyNo =
        mergedData.PolicyNo ||
        mergedData.policyNo ||
        mergedData.policyNumber;

      const finalPaymentLink = mergedData.paymentLink || paymentLink;
      const insurerId =
        request?.insurerId ||
        mergedData.gInsurerId ||
        mergedData.insurerId;
      const insurerCode =
        mergedData.insurerCode ||
        request?.workFlowInPut?.insurerCode ||
        "GD";

      const creatorId = await this.resolveCreatorId(
        mergedData,
        { workflowInstance },
        null,
        transactionId || orderId,
      );

      // Search if record already exists
      const candidates = [
        transactionId,
        orderId,
        mergedData.Transaction_ID,
        mergedData.digitPaymentId,
      ].filter((c): c is string => typeof c === "string" && c.trim().length > 0);

      let existingTx: PaymentTransactionResponse | null = null;
      for (const candidate of candidates) {
        try {
          const res = await firstValueFrom<PaymentTransactionResponse>(
            this.insurelogistService.GetPaymentTransaction({ id: "", transactionId: candidate }),
          );
          if (res && res.success && res.id) {
            existingTx = res;
            break;
          }
        } catch {
          // ignore
        }
      }

      const metadataObj = {
        policyNo,
        paymentLink: finalPaymentLink,
        insurerId,
        insurerCode,
        paymentType: mergedData.paymentType || "POLICY_PREMIUM_PAYMENT",
        digitPaymentId: mergedData.digitPaymentId,
        quoteProposalId: mergedData["quote/proposalId"],
        rawOutput: outputData,
      };

      if (!existingTx || !existingTx.id) {
        // Create new record with INITIATED status
        const createPayload = {
          entityId,
          instanceKey: transactionId || orderId,
          transactionId: transactionId || orderId,
          orderId: orderId || transactionId,
          workflowInstanceId: workflowInstance?.id,
          paymentGateway: "EXTERNAL",
          paymentMode: "UPI",
          amount,
          currency: mergedData.currency || "INR",
          paymentStatus: "INITIATED",
          metadata: JSON.stringify(metadataObj),
          meta: { createdBy: creatorId, updatedBy: creatorId },
        };

        this.logger.log("Creating PaymentTransaction record from workflow output", {
          orderId,
          transactionId,
          amount,
        });

        await firstValueFrom(
          this.insurelogistService.CreatePaymentTransaction(createPayload),
        );
      } else {
        let existingMeta: any = {};
        if (existingTx.metadata) {
          try {
            existingMeta =
              typeof existingTx.metadata === "string"
                ? JSON.parse(existingTx.metadata)
                : existingTx.metadata;
          } catch {
            existingMeta = {};
          }
        }

        const updatePayload: any = {
          id: existingTx.id,
          paymentStatus: existingTx.paymentStatus || "INITIATED",
          orderId: orderId || existingTx.orderId,
          transactionId: transactionId || existingTx.transactionId,
          amount: amount > 0 ? amount : existingTx.amount,
          metadata: JSON.stringify({ ...existingMeta, ...metadataObj }),
          meta: { createdBy: creatorId, updatedBy: creatorId },
        };

        this.logger.log("Updating existing PaymentTransaction record from workflow output", {
          id: existingTx.id,
          orderId,
        });

        await firstValueFrom(
          this.insurelogistService.UpdatePaymentTransactionStatus(updatePayload),
        );
      }
    } catch (err: any) {
      this.logger.warn(`Failed to auto-save payment transaction from workflow: ${err.message}`);
    }
  }

  /**
   * Direct payment callback persistence method
   * Called by WebhookHandlerService to ensure the PaymentTransaction row is ALWAYS updated/created
   * with the status from the webhook callback (SUCCESS / FAILED).
   */
  async recordPaymentCallback(
    insurerCode: string,
    payload: any,
    eventType: string = "PAYMENT",
  ): Promise<any> {
    const fakeStepInstance = {
      id: "webhook_direct_" + Date.now(),
      workflowInstanceId: payload.workflowInstanceId || null,
      workflowInstance: {
        id: payload.workflowInstanceId || null,
        entityId: payload.entityId || null,
      },
    };
    const fakeStep = {
      stepCode: "WEBHOOK_PAYMENT_RECORD",
      config: { recordType: "PAYMENT" },
    };
    const workFlowInput = {
      ...payload,
      insurerCode,
      eventType,
      webhookPayload: payload,
    };
    return await this.handlePaymentRecord(
      fakeStepInstance,
      fakeStep,
      workFlowInput,
      payload,
      Date.now(),
    );
  }
}

