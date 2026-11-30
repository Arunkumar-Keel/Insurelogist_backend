import { Injectable, Logger, OnModuleInit, Inject, MessageEvent } from '@nestjs/common';
import type { ClientGrpc } from '@nestjs/microservices';
import { firstValueFrom, Observable, Subject, concat, defer, interval, merge } from 'rxjs';
import { map, filter } from 'rxjs/operators';

interface InsurelogistServiceGrpc {
  GetPaymentTransaction(data: any): Observable<any>;
  GetProposalTransaction(data: any): Observable<any>;
  GetProposalDashboardStats(data: any): Observable<any>;
  GetAllPolicies(data: any): Observable<any>;
  UpdateProposalTransactionStatus(data: any): Observable<any>;
}

interface OrchestratorServiceGrpc {
  HandleWebhookCallback?(data: any): Observable<any>;
  handleWebhookCallback?(data: any): Observable<any>;
  GetProposalPaymentDetails?(data: any): Observable<any>;
  getProposalPaymentDetails?(data: any): Observable<any>;
}

@Injectable()
export class PaymentsService implements OnModuleInit {
  private readonly logger = new Logger(PaymentsService.name);
  private insurelogistSvc: InsurelogistServiceGrpc;
  private orchestratorSvc: OrchestratorServiceGrpc;
  private readonly policyIssuedSubject = new Subject<{
    type?: string;
    entityId?: string;
    refNo?: string;
    policyNumber?: string;
    policyDocumentUrl?: string;
    amount?: number | string;
    status?: string;
    timestamp?: string;
    userId?: string;
    createdBy?: string;
    gProductId?: string;
  }>();

  constructor(
    @Inject('INSURELOGIST') private readonly insurelogistClient: ClientGrpc,
    @Inject('ORCHESTRATION_SVC') private readonly orchestrationClient: ClientGrpc,
  ) { }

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
  async triggerCallbackWorkflow(
    insurerCode: string,
    payload: Record<string, string>,
  ): Promise<{ isSharedPayment?: boolean } | null> {
    try {
      this.logger.log(
        `Triggering PAYMENT_CALLBACK_WF for insurer: ${insurerCode} | refNo: ${payload.refNo}`,
      );
      const webhookFn =
        (this.orchestratorSvc as any)?.handleWebhookCallback ||
        (this.orchestratorSvc as any)?.HandleWebhookCallback;
      if (typeof webhookFn === 'function') {
        const res: any = await firstValueFrom(
          webhookFn.call(this.orchestratorSvc, {
            insurerCode,
            eventType: 'payment',
            payload: JSON.stringify(payload),
          }),
        );
        this.logger.log(`PAYMENT_CALLBACK_WF triggered successfully for refNo: ${payload.refNo}`);
        const parsed = res?.data
          ? typeof res.data === 'string'
            ? JSON.parse(res.data)
            : res.data
          : null;
        return parsed ? { isSharedPayment: Boolean(parsed.isSharedPayment) } : null;
      } else {
        this.logger.warn('OrchestrationService.handleWebhookCallback method not found');
        return null;
      }
    } catch (err) {
      // Do not block the browser redirect on workflow errors
      this.logger.warn(
        `PAYMENT_CALLBACK_WF trigger failed for refNo ${payload.refNo}: ${err.message}`,
      );
      return null;
    }
  }

  /**
   * Fetch combined Proposal and Payment details for "Share Payment" & "Proceed to Pay"
   */
  async getProposalPaymentDetails(params: {
    instanceId?: string;
    proposalInstanceId?: string;
    paymentInstanceId?: string;
    entityId?: string;
  }): Promise<any> {
    this.logger.log(
      `Fetching linked proposal & payment details with params: ${JSON.stringify(params)}`,
    );

    const grpcFn =
      (this.orchestratorSvc as any)?.getProposalPaymentDetails ||
      (this.orchestratorSvc as any)?.GetProposalPaymentDetails;

    if (typeof grpcFn !== 'function') {
      const protoMethods = Object.getOwnPropertyNames(
        Object.getPrototypeOf(this.orchestratorSvc || {}),
      ).filter((m) => m !== 'constructor');
      this.logger.error(
        `GetProposalPaymentDetails is not a function on OrchestrationService. Available proto methods: [${protoMethods.join(', ')}]. Please restart API Gateway to reload proto/orchestration.proto.`,
      );
      throw new Error(
        'OrchestrationService method getProposalPaymentDetails not found. Please restart API Gateway to reload proto/orchestration.proto.',
      );
    }

    const response: any = await firstValueFrom<any>(
      grpcFn.call(this.orchestratorSvc, {
        instanceId: params.instanceId || '',
        proposalInstanceId: params.proposalInstanceId || '',
        paymentInstanceId: params.paymentInstanceId || '',
        entityId: params.entityId || '',
      }),
    );

    if (!response || !response.success) {
      this.logger.warn(
        `Orchestration returned failure for proposal-payment details: ${response?.message}`,
      );
      throw new Error(
        response?.message || 'Unable to retrieve proposal and payment details',
      );
    }

    const parsedData = response.dataJson ? JSON.parse(response.dataJson) : null;

    if (parsedData) {
      if (parsedData.payment?.paymentFormHtml) {
        parsedData.payment.paymentLink = null;
        if (parsedData.summary) {
          parsedData.summary.paymentLink = null;
        }
      }
      try {
        const candidateKeys = [
          params.instanceId,
          params.paymentInstanceId,
          params.proposalInstanceId,
          params.entityId,
          parsedData.entityId,
          parsedData.paymentInstanceId,
          parsedData.proposalInstanceId,
          parsedData.payment?.paymentId,
          parsedData.payment?.orderId,
          parsedData.payment?.transactionId,
          parsedData.proposal?.proposalNumber,
          parsedData.summary?.proposalNumber,
        ].filter(Boolean) as string[];

        let dbRecord: any = null;
        for (const candidate of candidateKeys) {
          dbRecord = await this.getPaymentByRef(candidate);
          if (dbRecord) break;
        }

        if (dbRecord) {
          const rawStatus = String(dbRecord.paymentStatus || '').toUpperCase();
          const isSuccess =
            rawStatus === 'SUCCESS' ||
            rawStatus === 'COMPLETED' ||
            rawStatus === 'CHARGED' ||
            rawStatus === 'CAPTURED' ||
            rawStatus === 'PAID';
          const isFailed =
            rawStatus === 'FAILED' ||
            rawStatus === 'FAILURE' ||
            rawStatus === 'DECLINED' ||
            rawStatus === 'JUSPAY_DECLINED' ||
            rawStatus === 'AUTHENTICATION_FAILED' ||
            rawStatus === 'AUTHORIZATION_FAILED' ||
            rawStatus === 'AUTHORIZED' ||
            rawStatus.includes('DECLINED') ||
            rawStatus === 'CANCELLED';

          if (!parsedData.payment) parsedData.payment = {};
          if (!parsedData.summary) parsedData.summary = {};

          if (isSuccess) {
            parsedData.payment.status = 'SUCCESS';
            parsedData.payment.isPaid = true;
            parsedData.summary.paymentStatus = 'SUCCESS';
          } else if (isFailed) {
            parsedData.payment.status = 'FAILED';
            parsedData.payment.isPaid = false;
            parsedData.summary.paymentStatus = 'FAILED';
          }

          if (dbRecord.orderId && !parsedData.payment.orderId) {
            parsedData.payment.orderId = dbRecord.orderId;
          }
          if (dbRecord.transactionId && !parsedData.payment.transactionId) {
            parsedData.payment.transactionId = dbRecord.transactionId;
          }
          if (dbRecord.bankRefNo && !parsedData.payment.bankRefNo) {
            parsedData.payment.bankRefNo = dbRecord.bankRefNo;
          }
          if (dbRecord.paymentDate && !parsedData.payment.paymentDate) {
            parsedData.payment.paymentDate = dbRecord.paymentDate;
          }
          if (dbRecord.policyNumber) {
            if (!parsedData.proposal) parsedData.proposal = {};
            parsedData.proposal.policyNumber = dbRecord.policyNumber;
            parsedData.summary.policyNumber = dbRecord.policyNumber;
          }
        }
      } catch (err: any) {
        this.logger.warn(
          `Failed to enrich proposal-payment details from PaymentTransaction: ${err.message}`,
        );
      }
    }

    return parsedData;
  }

  /**
   * Fast polling endpoint logic to check payment status (SUCCESS / FAILED / PENDING).
   * Accepts paymentInstanceId (workflow UUID), orderId, or transactionId (e.g. PY000000197242).
   */
  async getPaymentStatus(instanceId: string): Promise<any> {
    if (!instanceId) {
      throw new Error('instanceId is required for polling payment status');
    }

    // 1. First attempt: Direct lookup in PaymentTransaction table
    let dbRecord = await this.getPaymentByRef(instanceId);

    // 2. Second attempt: If not found, lookup proposal-payment details from orchestrator
    // to resolve orderId, transactionId, or paymentId from the workflow instance
    let orchestratorDetails: any = null;
    let isSharedPayment = false;

    if (!dbRecord) {
      try {
        orchestratorDetails = await this.getProposalPaymentDetails({
          instanceId,
          paymentInstanceId: instanceId,
        });

        const paymentInfo = orchestratorDetails?.payment || {};
        isSharedPayment = Boolean(paymentInfo?.isSharedPayment);

        const candidateKeys = [
          paymentInfo.paymentId,
          paymentInfo.orderId,
          paymentInfo.transactionId,
          orchestratorDetails?.entityId,
        ].filter(Boolean);

        for (const candidate of candidateKeys) {
          dbRecord = await this.getPaymentByRef(candidate);
          if (dbRecord) break;
        }
      } catch (err: any) {
        this.logger.debug(
          `Orchestrator proposal-payment lookup for polling instanceId ${instanceId}: ${err.message}`,
        );
      }
    } else {
      try {
        const meta =
          typeof dbRecord.metadata === 'string'
            ? JSON.parse(dbRecord.metadata)
            : dbRecord.metadata;
        isSharedPayment = Boolean(meta?.isSharedPayment);
      } catch {
        // ignore
      }
    }

    // 3. Resolve status
    let rawStatus = dbRecord?.paymentStatus
      ? String(dbRecord.paymentStatus).toUpperCase()
      : '';

    // If still no DB record, check if orchestratorDetails has a status
    if (!rawStatus && orchestratorDetails?.payment?.status) {
      const orchStatus = String(orchestratorDetails.payment.status).toUpperCase();
      if (orchStatus === 'SUCCESS' || orchStatus === 'COMPLETED') {
        rawStatus = 'SUCCESS';
      } else if (orchStatus === 'FAILED' || orchStatus === 'FAILURE') {
        rawStatus = 'FAILED';
      }
    }

    if (!rawStatus) {
      rawStatus = 'PENDING'; // User hasn't finished payment yet on PG
    }

    const isSuccess =
      rawStatus === 'SUCCESS' ||
      rawStatus === 'COMPLETED' ||
      rawStatus === 'CHARGED' ||
      rawStatus === 'CAPTURED' ||
      rawStatus === 'PAID';
    const isFailed =
      rawStatus === 'FAILED' ||
      rawStatus === 'FAILURE' ||
      rawStatus === 'DECLINED' ||
      rawStatus === 'JUSPAY_DECLINED' ||
      rawStatus.includes('DECLINED') ||
      rawStatus === 'AUTHENTICATION_FAILED' ||
      rawStatus === 'AUTHORIZATION_FAILED' ||
      rawStatus === 'AUTHORIZED' ||
      rawStatus === 'CANCELLED';
    const isPending = !isSuccess && !isFailed;

    const normalizedStatus = isSuccess
      ? 'SUCCESS'
      : isFailed
        ? 'FAILED'
        : 'PENDING';

    let proposalNumber = orchestratorDetails?.proposal?.proposalNumber || null;
    let policyNumber = orchestratorDetails?.proposal?.policyNumber || null;

    if (!isSharedPayment || !proposalNumber) {
      try {
        const orch = await this.getProposalPaymentDetails({
          instanceId,
          paymentInstanceId: instanceId,
          entityId: dbRecord?.entityId,
        });
        if (orch?.payment?.isSharedPayment !== undefined) {
          isSharedPayment = Boolean(orch.payment.isSharedPayment);
        }
        if (!proposalNumber && orch?.proposal?.proposalNumber) {
          proposalNumber = orch.proposal.proposalNumber;
        }
        if (!policyNumber && orch?.proposal?.policyNumber) {
          policyNumber = orch.proposal.policyNumber;
        }
      } catch {
        // ignore
      }
    }

    if (!proposalNumber) {
      try {
        const candidateProps = [
          instanceId,
          dbRecord?.orderId,
          dbRecord?.transactionId,
          dbRecord?.instanceKey,
          dbRecord?.entityId,
        ].filter(Boolean);

        for (const cand of candidateProps) {
          const propRes = await firstValueFrom(
            this.insurelogistSvc.GetProposalTransaction({ transactionId: cand }),
          );
          if (propRes?.success && propRes?.id) {
            if (!proposalNumber) proposalNumber = propRes.proposalNumber || null;
            if (!policyNumber) policyNumber = propRes.policyNumber || null;
            break;
          }
        }
      } catch (err: any) {
        this.logger.debug(`Proposal transaction lookup failed: ${err.message}`);
      }
    }

    return {
      status: normalizedStatus,
      paymentStatus: normalizedStatus,
      isSuccess,
      isFailed,
      isPending,
      instanceId,
      orderId:
        dbRecord?.orderId ||
        orchestratorDetails?.payment?.paymentId ||
        null,
      transactionId: dbRecord?.transactionId || null,
      bankRefNo: dbRecord?.bankRefNo || null,
      amount: dbRecord?.amount
        ? Number(dbRecord.amount)
        : orchestratorDetails?.payment?.amount || 0,
      currency: dbRecord?.currency || 'INR',
      paymentDate: dbRecord?.paymentDate || dbRecord?.updatedAt || null,
      isSharedPayment,
      proposalNumber,
      policyNumber,
    };
  }

  /**
   * Broadcast an event when a policy is issued or downloaded
   */
  notifyPolicyIssued(event: {
    type?: string;
    entityId?: string;
    refNo?: string;
    policyNumber?: string;
    policyDocumentUrl?: string;
    amount?: number | string;
    status?: string;
    timestamp?: string;
    userId?: string;
    createdBy?: string;
    gProductId?: string;
  }) {
    this.logger.log(`Broadcasting policy event: ${JSON.stringify(event)}`);
    this.policyIssuedSubject.next({
      type: event.type || 'POLICY_ISSUED',
      timestamp: event.timestamp || new Date().toISOString(),
      ...event,
    });
  }

  /**
   * SSE Stream for real-time frontend updates without page refresh.
   * On connection, immediately delivers initial dashboard stats as the first event ('INITIAL_STATS'),
   * followed by continuous real-time updates ('POLICY_ISSUED', etc.) and heartbeat.
   */
  getPolicyStream(query?: { userId?: string; gProductId?: string }): Observable<MessageEvent> {
    const initial$ = defer(async () => {
      try {
        const stats = await this.getProposalDashboardStats(query || {});
        return {
          data: {
            type: 'INITIAL_STATS',
            timestamp: new Date().toISOString(),
            stats,
          },
        } as MessageEvent;
      } catch (err: any) {
        this.logger.warn(`Failed to fetch initial dashboard stats for SSE: ${err.message}`);
        return {
          data: {
            type: 'INITIAL_STATS',
            timestamp: new Date().toISOString(),
            stats: null,
            error: err.message,
          },
        } as MessageEvent;
      }
    });

    const live$ = this.policyIssuedSubject.asObservable().pipe(
      filter((payload: any) => {
        if (query?.userId) {
          const eventUserId = payload.userId || payload.createdBy;
          if (eventUserId && String(eventUserId) !== String(query.userId)) {
            return false;
          }
        }
        if (query?.gProductId) {
          if (payload.gProductId && String(payload.gProductId) !== String(query.gProductId)) {
            return false;
          }
        }
        return true;
      }),
      map(
        (payload) =>
        ({
          data: payload,
        } as MessageEvent),
      ),
    );

    return concat(initial$, live$);
  }

  /**
   * Fetch proposal dashboard stats (downloaded policies count, totals, recent policies)
   */
  async getProposalDashboardStats(query: { userId?: string; gProductId?: string }): Promise<any> {
    try {
      const response = await firstValueFrom(
        this.insurelogistSvc.GetProposalDashboardStats({
          userId: query?.userId || '',
          gProductId: query?.gProductId || '',
        }),
      );

      // Structure rich gProduct & gSubProduct objects and parse metadata
      if (response && Array.isArray(response.recentPolicies)) {
        response.recentPolicies = response.recentPolicies.map((p: any) => this.formatPolicyRecord(p));
      }

      return {
        ...response,
        productWiseCounts: response?.productWiseCounts || [],
        subProductWiseCounts: response?.subProductWiseCounts || [],
      };
    } catch (err: any) {
      this.logger.error(`Error fetching proposal dashboard stats: ${err.message}`);
      return {
        success: false,
        message: err.message,
        successfulPaymentsCount: 0,
        downloadedPoliciesCount: 0,
        pendingDownloadPoliciesCount: 0,
        totalPoliciesCount: 0,
        totalProposalsCount: 0,
        totalPremiumAmount: 0,
        productWiseCounts: [],
        subProductWiseCounts: [],
        recentPolicies: [],
      };
    }
  }

  /**
   * Helper to format a proposal transaction into a rich Policy item
   * Parsing metadata string to JSON object and structuring gProduct/gSubProduct
   */
  private formatPolicyRecord(p: any): any {
    let metadata = p.metadata;
    if (typeof metadata === 'string') {
      try {
        metadata = JSON.parse(metadata);
      } catch {
        // ignore
      }
    }
    const prodId = p.gProductId || p.gProduct?.id || '';
    const prodName = p.gProductName || p.gProduct?.name || '';
    const subProdId = p.gSubProductId || p.gSubProduct?.id || '';
    const subProdName = p.gSubProductName || p.gSubProduct?.name || '';

    const isDownloaded = Boolean(
      p.policyDocumentUrl &&
      String(p.policyDocumentUrl).trim().length > 0 &&
      p.policyDocumentUrl !== '[object Object]',
    );
    const isPaymentSuccess =
      ['SUCCESS', 'CONVERTED_TO_POLICY', 'COMPLETED', 'PAYMENT_SUCCESS'].includes(
        String(p.proposalStatus || '').toUpperCase(),
      ) ||
      Boolean(p.policyNumber) ||
      isDownloaded;

    let uploadResponse = p.policyUploadResponse;
    if (typeof uploadResponse === 'string') {
      try {
        uploadResponse = JSON.parse(uploadResponse);
      } catch {
        // ignore
      }
    }

    return {
      ...p,
      gProductId: prodId,
      gProductName: prodName,
      gSubProductId: subProdId,
      gSubProductName: subProdName,
      metadata,
      policyUploadStatus: p.policyUploadStatus || (isDownloaded ? 'PENDING' : null),
      policyUploadResponse: uploadResponse || null,
      policyUploadError: p.policyUploadError || null,
      policyUploadRetryCount: p.policyUploadRetryCount ? Number(p.policyUploadRetryCount) : 0,
      policyUploadAttemptedAt: p.policyUploadAttemptedAt || null,
      paymentStatus: isPaymentSuccess ? 'SUCCESS' : (p.proposalStatus || 'INITIATED'),
      isPolicyDownloaded: isDownloaded,
      canDownloadPolicy: isPaymentSuccess && !isDownloaded,
      downloadWorkflowCode:
        p.downloadWorkflowCode ||
        (prodName.toUpperCase().includes('HEALTH') ? 'HLTH_POLICY_DOWNLOAD_WF' : 'MTOR_POLICY_DOWNLOAD_WF'),
      gProduct: {
        id: prodId,
        name: prodName,
      },
      gSubProduct: {
        id: subProdId,
        name: subProdName,
      },
    };
  }

  /**
   * Fetch paginated list of all policies with filters and metadata
   */
  async getAllPolicies(query: {
    page?: number;
    limit?: number;
    gProductId?: string;
    gSubProductId?: string;
    userId?: string;
    search?: string;
    status?: string;
    startDate?: string;
    endDate?: string;
    isDownloaded?: boolean;
    meta?: any;
  }): Promise<any> {
    try {
      const response = await firstValueFrom(
        this.insurelogistSvc.GetAllPolicies({
          page: Number(query?.page) || 1,
          limit: Number(query?.limit) || 10,
          gProductId: query?.gProductId || '',
          gSubProductId: query?.gSubProductId || '',
          userId: query?.userId || '',
          search: query?.search || '',
          status: query?.status || '',
          startDate: query?.startDate || '',
          endDate: query?.endDate || '',
          isDownloaded: typeof query?.isDownloaded === 'boolean' ? query.isDownloaded : undefined,
          meta: query?.meta,
        }),
      );

      const policies = (response?.policies || []).map((p: any) => this.formatPolicyRecord(p));

      return {
        success: response?.success ?? true,
        message: response?.message || 'Policies fetched successfully',
        totalCount: response?.totalCount || 0,
        page: response?.page || 1,
        limit: response?.limit || 10,
        totalPages: response?.totalPages || 1,
        policies,
      };
    } catch (err: any) {
      this.logger.error(`Error fetching all policies: ${err.message}`);
      return {
        success: false,
        message: err.message,
        totalCount: 0,
        page: Number(query?.page) || 1,
        limit: Number(query?.limit) || 10,
        totalPages: 0,
        policies: [],
      };
    }
  }

  /**
   * Retry OCR Policy Upload on-demand for a specific proposal/policy record
   */
  async retryPolicyOcrUpload(id: string, meta?: any): Promise<any> {
    try {
      const proposal = await firstValueFrom(
        this.insurelogistSvc.GetProposalTransaction({ id, meta }),
      );

      if (!proposal || !proposal.success) {
        return {
          success: false,
          message: proposal?.message || 'Proposal transaction not found',
        };
      }

      const policyUrl = proposal.policyDocumentUrl;
      if (!policyUrl || !policyUrl.startsWith('http')) {
        return {
          success: false,
          message: 'No valid policy document URL found for this proposal to upload',
        };
      }

      // Setting policyUploadStatus = 'PENDING' triggers immediate upload in insurelogist-svc
      const updateResult = await firstValueFrom(
        this.insurelogistSvc.UpdateProposalTransactionStatus({
          id,
          policyUploadStatus: 'PENDING',
          policyDocumentUrl: policyUrl,
          meta,
        }),
      );

      return {
        success: true,
        message: 'Policy OCR upload retry initiated successfully',
        data: this.formatPolicyRecord(updateResult),
      };
    } catch (err: any) {
      this.logger.error(`Failed to retry OCR upload for ${id}: ${err.message}`);
      return {
        success: false,
        message: `Failed to retry OCR upload: ${err.message}`,
      };
    }
  }
}



