import { Inject, Injectable } from '@nestjs/common';
import { CreateLeadDto, CreateLeadRequestDto, ListLeadRequestDto } from './dto/lead.dto';
import { firstValueFrom, Observable } from 'rxjs';
import { Lead, ListLead } from './interface/lead.interface';
import type { ClientGrpc } from '@nestjs/microservices';
import { DeleteDto } from '@app/shared/dtos/pagination.dto';

interface generalBankBranchGrpc {
  CreateLead(data: CreateLeadRequestDto): Observable<Lead>;
  CreateLeadNew(data: CreateLeadRequestDto): Observable<Lead>;
  getLead(data: { id: string ,meta?: Record<string, any>}): Observable<Lead>;
  listLead(data: { page: number; limit: number ,meta?: Record<string, any>}): Observable<{
    items: Lead[];
    total: number;
    currentPage: number;
    page: number;
  }>;
  UpdateLead(data: CreateLeadDto): Observable<Lead>;
  DeleteLead(data: { ids: string[] }): Observable<{}>;
}

@Injectable()
export class LeadService {
  private grpcService: generalBankBranchGrpc;

  constructor(@Inject('INSURELOGIST') private readonly client: ClientGrpc) { }

  onModuleInit() {
    this.grpcService = this.client.getService<generalBankBranchGrpc>('InsurelogistService');
  }


  async CreateLead(dto: any) {
    const { addresses, contacts,authToken,meta, ...leadData } = dto;
    const grpcRequest: any = {
    lead: {
      ...leadData,
      authToken, 
      meta
    },
      addresses,
      contacts,
    };
    return await firstValueFrom(this.grpcService.CreateLead(grpcRequest));
  }

   async CreateLeadNew(dto: any) {
    const { addresses, contacts,authToken,meta, ...leadData } = dto;
    const grpcRequest: any = {
    lead: {
      ...leadData,
      authToken, 
      meta
    },
      addresses,
      contacts,
    };
    return await firstValueFrom(this.grpcService.CreateLeadNew(grpcRequest));
  }
   async getLead (id: string,meta?: Record<string, any>) {
     let result=  await firstValueFrom(this.grpcService.getLead ({ id ,meta}));
     return result
    }

  async UpdateLead(id: string, dto: any) {

    const { addresses, contacts, authToken,meta,...leadData } = dto;
    const grpcRequest: any = {
    lead: {
      ...leadData,
      id,
      authToken, 
      meta
    }, addresses,
      contacts,
    };
    return await firstValueFrom(this.grpcService.UpdateLead(grpcRequest as any));
  }


  async listLead(pagination: ListLead,meta?:any) {
     const {
      page = 1,
      limit = 10,
      filters = {},
      sortBy = "createdAt",
      sortOrder = "desc",
      searchTerm,
      dropdown = false,
    } = pagination;
    const grpcPayload: any = {
      page,
      limit,
      sortBy,
      sortOrder,
      searchTerm,
      dropdown,
       ...filters, 
       meta
    };
      const res = await firstValueFrom(this.grpcService.listLead(grpcPayload));
       const total =  res.total ?? 0;
    return {
      items: res.items || [],
      total: total,
      currentPage: res.currentPage ?? page,
      totalPages: res.page ?? (limit ? Math.ceil(total / limit) : 0),
      limit,
    };
  }
  

    async DeleteLead(dto:DeleteDto) {
      return await firstValueFrom(this.grpcService.DeleteLead({ ids: dto.ids}));
    }


}
