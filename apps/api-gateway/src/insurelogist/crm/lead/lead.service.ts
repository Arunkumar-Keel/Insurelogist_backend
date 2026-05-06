import { Inject, Injectable, OnModuleInit } from '@nestjs/common';
import type { ClientGrpc } from '@nestjs/microservices';
import { firstValueFrom, Observable } from 'rxjs';
import { DeleteDto } from '@app/shared/dtos/pagination.dto';
import { ConfigService } from '@nestjs/config';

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
  GetLeadHistory(data: { id: string; meta?: Record<string, any> }): Observable<any>;
  ListLeadHistory(data: any): Observable<any>;
  GetTelecallersDropdown(data: { clusterLeadId: string; tenantId?: string; meta?: any }): Observable<any>;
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

  constructor(
    @Inject('INSURELOGIST') private readonly client: ClientGrpc,
    private readonly configService: ConfigService,
  ) {}

  onModuleInit() {
    this.grpcService = this.client.getService<InsurelogistGrpc>('InsurelogistService');
  }

  /**
   * Helper to construct full URLs for lead documents
   */
  private transformLeadUrls(lead: any): any {
    if (!lead) return lead;

    const cloudFront = this.configService.get<string>('AWS_CLOUDFRONT_URL', '').replace(/\/$/, '');
    
    const paths = {
      policy: this.configService.get<string>('PATH_INS_LEADS_POL_DOC', '').replace(/^\/|\/$/g, ''),
      quote: this.configService.get<string>('PATH_INS_LEADS_QUOTE_DOC', '').replace(/^\/|\/$/g, ''),
      payment: this.configService.get<string>('PATH_INS_LEADS_PMT_PROOF', '').replace(/^\/|\/$/g, ''),
    };

    if (lead.policyDocumentUrl && !lead.policyDocumentUrl.startsWith('http')) {
      lead.policyDocumentUrl = `${cloudFront}/${paths.policy}/${lead.policyDocumentUrl}`;
    }
    if (lead.quoteDocumentUrl && !lead.quoteDocumentUrl.startsWith('http')) {
      lead.quoteDocumentUrl = `${cloudFront}/${paths.quote}/${lead.quoteDocumentUrl}`;
    }
    if (lead.paymentProofUrl && !lead.paymentProofUrl.startsWith('http')) {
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
      sortBy = 'createdAt',
      sortOrder = 'desc',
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
      res.items = res.items.map(item => this.transformLeadUrls(item));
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
    return firstValueFrom(
      this.grpcService.ListLeadHistory({ ...input, meta }),
    );
  }

  async getTelecallersDropdown(clusterLeadId: string, tenantId?: string, meta?: any): Promise<any> {
    return firstValueFrom(
      this.grpcService.GetTelecallersDropdown({ clusterLeadId, tenantId, meta }),
    );
  }
}
