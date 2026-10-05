import { Inject, Injectable, OnModuleInit, Optional } from "@nestjs/common";
import type { ClientGrpc } from "@nestjs/microservices";
import { firstValueFrom, Observable } from "rxjs";
import { DeleteDto } from "@app/shared/dtos/pagination.dto";
import { ConfigService } from "@nestjs/config";

// ---------------------------------------------------------------------------
// gRPC service interface (mirrors InsurelogistService in insurelogist-svc.proto)
// ---------------------------------------------------------------------------
interface InsurelogistGrpc {
  CreateLead(data: any): Observable<any>;
  getLead(data: { id: string; meta?: Record<string, any> }): Observable<any>;
  listLead(data: any): Observable<{
    items: any[];
    total: number;
    currentPage: number;
    page: number;
  }>;
  UpdateLead(data: any): Observable<any>;
  DeleteLead(data: { ids: string[] }): Observable<any>;
  GetLeadHistory(data: {
    id: string;
    meta?: Record<string, any>;
  }): Observable<any>;
  ListLeadHistory(data: any): Observable<any>;
  GetTelecallersDropdown(data: {
    clusterLeadId: string;
    tenantId?: string;
    meta?: any;
  }): Observable<any>;
  GetJourneyDomainDetails(data: {
    entityIds: string[];
    meta?: any;
  }): Observable<any>;
  GetProposalTransaction(data: {
    id?: string;
    transactionId?: string;
    meta?: any;
  }): Observable<any>;
}

interface OrchestrationGrpc {
  ListJourneyWorkflows(data: any): Observable<any>;
}

// ---------------------------------------------------------------------------
// Lead pagination input shape
// ---------------------------------------------------------------------------
export interface LeadListInput {
  page?: number;
  limit?: number;
  sortBy?: string;
  sortOrder?: string;
  searchTerm?: string;
  dropdown?: boolean;
  filters?: Record<string, any>;
}

@Injectable()
export class LeadService implements OnModuleInit {
  private grpcService: InsurelogistGrpc;
  private orchestrationGrpc: OrchestrationGrpc;
  private masterGrpc?: any;
  private insurerCache = new Map<string, string>();
  private insurerIdByCode = new Map<string, string>();
  private subProductCache = new Map<string, string>();

  constructor(
    @Inject("INSURELOGIST") private readonly client: ClientGrpc,
    @Inject("ORCHESTRATION_SVC")
    private readonly orchestrationClient: ClientGrpc,
    @Optional()
    @Inject("MASTER_MANAGEMENT")
    private readonly masterClient: ClientGrpc,
    @Optional()
    @Inject("API_ENGINE")
    private readonly apiEngineClient: ClientGrpc,
    private readonly configService: ConfigService,
  ) {}

  onModuleInit() {
    this.grpcService = this.client.getService<InsurelogistGrpc>(
      "InsurelogistService",
    );
    this.orchestrationGrpc =
      this.orchestrationClient.getService<OrchestrationGrpc>(
        "OrchestrationService",
      );
    if (this.masterClient) {
      try {
        this.masterGrpc = this.masterClient.getService<any>(
          "MasterManagementService",
        );
      } catch (e) {
        // Continue gracefully if master client fails to bind
      }
    }
    this.warmMasterCache().catch(() => {});
  }

  private async warmMasterCache() {
    const promises: Promise<any>[] = [];

    if (this.masterGrpc) {
      promises.push(
        firstValueFrom(
          this.masterGrpc.ListInsurers({ page: 1, limit: 200, filters: {} }),
        )
          .then((insurersRes: any) => {
            if (insurersRes?.items) {
              for (const ins of insurersRes.items) {
                if (ins.id && ins.companyName)
                  this.insurerCache.set(ins.id, ins.companyName);
                if (ins.companyCode && ins.companyName)
                  this.insurerCache.set(
                    ins.companyCode.toUpperCase(),
                    ins.companyName,
                  );
                if (ins.companyCode && ins.id) {
                  this.insurerIdByCode.set(
                    ins.companyCode.toUpperCase(),
                    ins.id,
                  );
                  this.insurerIdByCode.set(
                    ins.companyCode.toLowerCase(),
                    ins.id,
                  );
                }
                if (ins.id) {
                  this.insurerIdByCode.set(ins.id, ins.id);
                }
              }
            }
          })
          .catch(() => null),
      );

      const listKvs =
        this.masterGrpc.listGeneralKeyValueStoreAll ||
        this.masterGrpc.ListGeneralKeyValueStoreAll;
      if (typeof listKvs === "function") {
        promises.push(
          firstValueFrom(
            listKvs.call(this.masterGrpc, { page: 1, limit: 1000 }),
          )
            .then((subProductsRes: any) => {
              if (subProductsRes?.items) {
                for (const sp of subProductsRes.items) {
                  if (sp.id && sp.keyName) {
                    this.subProductCache.set(sp.id, sp.keyName);
                    this.subProductCache.set(sp.id.toLowerCase(), sp.keyName);
                  }
                  if (sp.code && sp.keyName) {
                    this.subProductCache.set(sp.code, sp.keyName);
                    this.subProductCache.set(sp.code.toLowerCase(), sp.keyName);
                  }
                }
              }
            })
            .catch(() => null),
        );
      }
    }

    if (this.apiEngineClient) {
      try {
        const apiEngineSvc =
          this.apiEngineClient.getService<any>("ApiEngineService");
        if (apiEngineSvc?.ListInsurerRegistries) {
          promises.push(
            firstValueFrom(
              apiEngineSvc.ListInsurerRegistries({ page: 1, limit: 200 }),
            )
              .then((regRes: any) => {
                if (regRes?.insurerRegistries) {
                  for (const reg of regRes.insurerRegistries) {
                    if (reg.id && reg.gInsurerId) {
                      this.insurerIdByCode.set(reg.id, reg.gInsurerId);
                    }
                  }
                }
              })
              .catch(() => null),
          );
        }
      } catch (e) {
        // Continue gracefully
      }
    }

    await Promise.all(promises);
  }

  private resolveInsurerId(...keys: (string | undefined)[]): string {
    const cleaned = keys
      .map((k) => (k ? String(k).trim() : ""))
      .filter(Boolean);
    // 1. First priority: Check if any key maps to a known insurer UUID via code or registry ID
    for (const key of cleaned) {
      const cached =
        this.insurerIdByCode.get(key) ||
        this.insurerIdByCode.get(key.toUpperCase());
      if (cached) return cached;
    }
    // 2. Second priority: If any key is already a valid UUID
    for (const key of cleaned) {
      if (
        /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
          key,
        )
      ) {
        return key;
      }
    }
    return "";
  }

  private resolveCompanyName(
    insurerKey?: string,
    groupCompany?: string,
  ): string {
    const key = insurerKey?.trim();
    return (
      (key &&
        (this.insurerCache.get(key) ||
          this.insurerCache.get(key.toUpperCase()))) ||
      groupCompany?.trim() ||
      ""
    );
  }

  private resolveSubProductName(
    subProductId?: string,
    groupSubProduct?: string,
    leadSubProduct?: string,
    proposalSubProduct?: string,
  ): string {
    const id = subProductId?.trim();
    return (
      groupSubProduct?.trim() ||
      leadSubProduct?.trim() ||
      proposalSubProduct?.trim() ||
      (id &&
        (this.subProductCache.get(id) ||
          this.subProductCache.get(id.toLowerCase()))) ||
      ""
    );
  }

  private extractVariantName(latestProposal: any, group: any): string {
    if (group?.variantName?.trim()) return group.variantName.trim();
    const meta =
      typeof latestProposal?.metadata === "string"
        ? (() => {
            try {
              return JSON.parse(latestProposal.metadata);
            } catch {
              return null;
            }
          })()
        : latestProposal?.metadata;

    return (
      meta?.variantName ||
      meta?.planName ||
      meta?.mVariantName ||
      meta?.proposalDetails?.planName ||
      latestProposal?.variantId ||
      ""
    );
  }

  /**
   * Helper to construct full URLs for lead documents
   */
  private transformLeadUrls(lead: any): any {
    if (!lead) return lead;

    const cloudFront = this.configService
      .get<string>("AWS_CLOUDFRONT_URL", "")
      .replace(/\/$/, "");

    const paths = {
      policy: this.configService
        .get<string>("PATH_INS_LEADS_POL_DOC", "")
        .replace(/^\/|\/$/g, ""),
      quote: this.configService
        .get<string>("PATH_INS_LEADS_QUOTE_DOC", "")
        .replace(/^\/|\/$/g, ""),
      payment: this.configService
        .get<string>("PATH_INS_LEADS_PMT_PROOF", "")
        .replace(/^\/|\/$/g, ""),
    };

    if (lead.policyDocumentUrl && !lead.policyDocumentUrl.startsWith("http")) {
      lead.policyDocumentUrl = `${cloudFront}/${paths.policy}/${lead.policyDocumentUrl}`;
    }
    if (lead.quoteDocumentUrl && !lead.quoteDocumentUrl.startsWith("http")) {
      lead.quoteDocumentUrl = `${cloudFront}/${paths.quote}/${lead.quoteDocumentUrl}`;
    }
    if (lead.paymentProofUrl && !lead.paymentProofUrl.startsWith("http")) {
      lead.paymentProofUrl = `${cloudFront}/${paths.payment}/${lead.paymentProofUrl}`;
    }

    return lead;
  }

  // ── Create ─────────────────────────────────────────────────────────────────
  async CreateLead(dto: any): Promise<any> {
    const { addresses, contacts, authToken, meta, ...leadData } = dto;
    const grpcRequest = {
      lead: { ...leadData, authToken, meta },
      addresses: addresses ?? [],
      contacts: contacts ?? [],
    };
    const lead = await firstValueFrom(this.grpcService.CreateLead(grpcRequest));
    return this.transformLeadUrls(lead);
  }

  // ── Get by ID ──────────────────────────────────────────────────────────────
  async getLead(id: string, meta?: Record<string, any>): Promise<any> {
    const lead = await firstValueFrom(this.grpcService.getLead({ id, meta }));
    return this.transformLeadUrls(lead);
  }

  // ── Update ─────────────────────────────────────────────────────────────────
  async UpdateLead(id: string, dto: any): Promise<any> {
    const { addresses, contacts, authToken, meta, ...leadData } = dto;
    const grpcRequest = {
      lead: { ...leadData, id, authToken, meta },
      addresses: addresses ?? [],
      contacts: contacts ?? [],
    };
    const lead = await firstValueFrom(this.grpcService.UpdateLead(grpcRequest));
    return this.transformLeadUrls(lead);
  }

  // ── List ───────────────────────────────────────────────────────────────────
  async listLead(input: LeadListInput, meta?: any): Promise<any> {
    const {
      page = 1,
      limit = 10,
      filters = {},
      sortBy = "createdAt",
      sortOrder = "desc",
      searchTerm,
      dropdown = false,
    } = input;

    const grpcPayload = {
      page,
      limit,
      sortBy,
      sortOrder,
      searchTerm,
      dropdown,
      meta,
      ...filters,
    };

    const res = await firstValueFrom(this.grpcService.listLead(grpcPayload));

    if (res.items) {
      res.items = res.items.map((item) => this.transformLeadUrls(item));
    }

    const total = res.total ?? 0;

    return {
      items: res.items ?? [],
      total,
      currentPage: res.currentPage ?? page,
      totalPages: limit ? Math.ceil(total / limit) : 0,
      limit,
    };
  }

  // ── Delete ─────────────────────────────────────────────────────────────────
  async DeleteLead(dto: DeleteDto): Promise<any> {
    return firstValueFrom(this.grpcService.DeleteLead({ ids: dto.ids }));
  }

  // ── History ────────────────────────────────────────────────────────────────
  async getLeadHistory(id: string, meta?: Record<string, any>): Promise<any> {
    return firstValueFrom(this.grpcService.GetLeadHistory({ id, meta }));
  }

  async listLeadHistory(input: any, meta?: any): Promise<any> {
    return firstValueFrom(this.grpcService.ListLeadHistory({ ...input, meta }));
  }

  async getTelecallersDropdown(
    clusterLeadId: string,
    tenantId?: string,
    meta?: any,
  ): Promise<any> {
    return firstValueFrom(
      this.grpcService.GetTelecallersDropdown({
        clusterLeadId,
        tenantId,
        meta,
      }),
    );
  }

  // ── Journey History (Workflows + Proposals + Payments) ────────────────────
  async listJourneyHistory(
    query: {
      userId?: string;
      entityId?: string;
      status?: string;
      gProductId?: string;
      page?: number;
      limit?: number;
      proposalNumber?: string;
    },
    meta?: any,
  ): Promise<any> {
    const page = Number(query.page) || 1;
    const limit = Number(query.limit) || 10;

    if (query.proposalNumber) {
      try {
        const propRes: any = await firstValueFrom(
          this.grpcService.GetProposalTransaction({ id: "", transactionId: query.proposalNumber, meta }),
        );
        if (propRes?.success && propRes.entityId) {
          query.entityId = propRes.entityId;
        } else {
          return { items: [], total: 0, page, limit };
        }
      } catch (err) {
        return { items: [], total: 0, page, limit };
      }
    }

    // 1. Fetch journey workflow groups from orchestration-svc
    const workflowRes = await firstValueFrom(
      this.orchestrationGrpc.ListJourneyWorkflows({
        userId: query.userId,
        entityId: query.entityId,
        status: query.status,
        gProductId: query.gProductId,
        page,
        limit,
        meta,
      }),
    );

    const journeyGroups = workflowRes?.items || [];
    if (!journeyGroups.length) {
      return {
        items: [],
        total: workflowRes?.total || 0,
        page,
        limit,
      };
    }

    // 2. Extract entityIds to fetch domain details (leads, proposals, payments) from insurelogist-svc
    const entityIds = journeyGroups.map((g: any) => g.entityId).filter(Boolean);

    const domainMap = new Map<string, any>();
    if (entityIds.length > 0) {
      try {
        const domainRes = await firstValueFrom(
          this.grpcService.GetJourneyDomainDetails({ entityIds, meta }),
        );
        if (domainRes?.items) {
          domainRes.items.forEach((item: any) => {
            domainMap.set(item.entityId, item);
          });
        }
      } catch (err) {
        // Continue gracefully if domain lookup encounters an issue
      }
      if (
        this.insurerIdByCode.size === 0 &&
        (this.masterGrpc || this.apiEngineClient)
      ) {
        await this.warmMasterCache();
      }

      // 3. Merge workflows with domain transactions and lead details
      const enrichedItems = journeyGroups.map((group: any) => {
        const domain = domainMap.get(group.entityId) || {};
        const lead = domain.lead || null;
        const proposals = domain.proposals || [];
        const payments = domain.payments || [];

        // Latest proposal and payment
        const latestProposal = proposals.length > 0 ? proposals[0] : null;
        const latestPayment = payments.length > 0 ? payments[0] : null;

        const gSubProductId =
          lead?.gSubProductId ||
          latestProposal?.gSubProductId ||
          group.gSubProductId ||
          "";

        const proposalSubProductName =
          latestProposal?.metadata?.gSubProductName ||
          latestProposal?.metadata?.subProductName ||
          latestProposal?.metadata?.planName ||
          latestProposal?.metadata?.productName ||
          "";

        const gSubProductName = this.resolveSubProductName(
          gSubProductId,
          group.gSubProductName,
          lead?.gSubProductName,
          proposalSubProductName,
        );

        const insurerId = this.resolveInsurerId(
          group.insurerId,
          latestProposal?.insurerCode,
          group.iRegistryId,
          lead?.gInsurerId,
        );

        const insurerKey =
          insurerId ||
          latestProposal?.insurerCode ||
          group.insurerId ||
          group.iRegistryId ||
          "";

        const companyName = this.resolveCompanyName(
          insurerKey,
          group.companyName,
        );

        const variantName = this.extractVariantName(latestProposal, group);
        const proposalNumber =
          latestProposal?.proposalNumber || group.proposalNumber || "";
        const policyNumber =
          latestProposal?.policyNumber || group.policyNumber || "";
        const proposerName = group.proposerName || "";
        const agentName =
          group.user_name ||
          group.agentName ||
          lead?.user_name ||
          lead?.agentName ||
          "system";
        const userName = agentName;

        const paymentAmount =
          typeof latestPayment?.amount === "number" && latestPayment.amount > 0
            ? latestPayment.amount
            : latestProposal?.premiumAmount &&
                Number(latestProposal.premiumAmount) > 0
              ? Number(latestProposal.premiumAmount)
              : typeof group.paymentAmount === "number" &&
                  group.paymentAmount > 0
                ? group.paymentAmount
                : lead?.premiumAmount && Number(lead.premiumAmount) > 0
                  ? Number(lead.premiumAmount)
                  : 0;

        const lastStepStatus =
          group.lastStepStatus ||
          (group.workflows && group.workflows.length > 0
            ? group.workflows[0]?.workflowCode
            : "") ||
          "";
        const transactionId =
          latestProposal?.transactionId ||
          latestPayment?.transactionId ||
          group.transactionId ||
          group.instanceKey ||
          "";

        return {
          entityId: group.entityId,
          userId: group.userId,
          user_name: userName,
          agentName: agentName,
          startedAt: group.startedAt,
          updatedAt: group.updatedAt,
          status: group.latestStatus,
          gProductId: group.gProductId || "",
          gSubProductId,
          gSubProductName,
          variantName,
          proposalNumber,
          companyName,
          policyNumber,
          proposerName,
          paymentAmount,
          lastStepStatus,
          insurerId,
          transactionId,
          lead: lead
            ? {
                id: lead.id,
                firstName: lead.firstName,
                lastName: lead.lastName,
                mobile: lead.mobile,
                email: lead.email,
                statusName: lead.statusName,
                gProductId: lead.gProductId,
                gSubProductId: lead.gSubProductId,
                gSubProductName: lead.gSubProductName || gSubProductName,
                premiumAmount: lead.premiumAmount,
                user_name: userName,
                agentName: agentName,
              }
            : null,
          proposal: latestProposal
            ? {
                id: latestProposal.id,
                proposalNumber: latestProposal.proposalNumber || "",
                policyNumber: latestProposal.policyNumber || "",
                refId: latestProposal.transactionId || "",
                transactionId: latestProposal.transactionId || "",
                proposalStatus: latestProposal.proposalStatus || "",
                insurerCode: latestProposal.insurerCode || "",
                companyName,
                variantName,
                premiumAmount: latestProposal.premiumAmount,
                loadingAmount: latestProposal.loadingAmount,
                uwDecision: latestProposal.uwDecision,
                uwRemarks: latestProposal.uwRemarks,
                createdAt: latestProposal.createdAt,
              }
            : null,
          payment: latestPayment
            ? {
                id: latestPayment.id,
                orderId: latestPayment.orderId || "",
                transactionId: latestPayment.transactionId || "",
                amount: latestPayment.amount,
                paymentStatus: latestPayment.paymentStatus || "",
                gateway: latestPayment.gateway || "",
                createdAt: latestPayment.createdAt,
              }
            : null,
          workflows: group.workflows || [],
          proposals,
          payments,
        };
      });

      return {
        items: enrichedItems,
        total: workflowRes?.total || enrichedItems.length,
        page,
        limit,
      };
    }
  }
}
