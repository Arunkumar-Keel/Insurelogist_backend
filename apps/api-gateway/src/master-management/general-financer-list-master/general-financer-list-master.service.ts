import { Inject, Injectable } from '@nestjs/common';
import { firstValueFrom, Observable } from 'rxjs';
import { CreateGeneralFinancerListDto,SearchGeneralFinancerListDto, UpdateGeneralFinancerListDto } from './dto/general-financer-list-master.dto';
import { GeneralFinancerList } from './interface/general-financer-list-master.interface';
import type { ClientGrpc } from '@nestjs/microservices';
import { ListGeneralCoverageParams } from '../coverage/interface/general-coverage.interface';
import { DeleteDto } from '@app/shared/dtos/pagination.dto';

interface IMasterManagementServiceGrpc {
 CreateGeneralFinancerListMaster(data: CreateGeneralFinancerListDto,meta?: Record<string, any>): Observable<GeneralFinancerList>;
  ListGeneralFinancerListMasterAll(data: {}): Observable<{ items: GeneralFinancerList[] }>;
  GetGeneralFinancerListMaster(data: { id: string ,meta?: Record<string, any>}): Observable<GeneralFinancerList>;
  ListGeneralFinancerListMaster(data: { page: number; limit: number }): Observable<{
      items: GeneralFinancerList[];
      totalItems: number;
      currentPage: number;
      totalPages: number;
    }>;
  updateGeneralFinancerListMaster(data: { id: string,meta?: Record<string, any> } & UpdateGeneralFinancerListDto): Observable<GeneralFinancerList>;
  deleteGeneralFinancerListMaster(data: { ids: string[] ,meta?: Record<string, any>}): Observable<{}>;
  SearchGeneralFinancerListMaster(data: SearchGeneralFinancerListDto): Observable<{ items: SearchGeneralFinancerListDto[]; total: number }>;
}
@Injectable()
export class GeneralFinancerListMasterService {
   private grpcService: IMasterManagementServiceGrpc;
  
    constructor(@Inject('MASTER_MANAGEMENT') private readonly client: ClientGrpc) { }
  
    onModuleInit() {
      this.grpcService = this.client.getService<IMasterManagementServiceGrpc>('MasterManagementService');
    }
  async CreateGeneralFinancerListMaster(dto: CreateGeneralFinancerListDto,meta?: Record<string, any>) {
    const payload = { ...dto, meta };  
     return await firstValueFrom(this.grpcService.CreateGeneralFinancerListMaster(payload));
 
   }
   
  
 
   async GetGeneralFinancerListMaster(id: string,meta?: Record<string, any>) {
     return await firstValueFrom(this.grpcService.GetGeneralFinancerListMaster({ id,meta }));
   }
 
   async listGeneralFinancerListMaster(pagination: ListGeneralCoverageParams) {
 const {
    page,
    limit,
    filters = {},
    sortBy,
    sortOrder,
    searchTerm,
    dropdown,
  } = pagination;
   const grpcPayload: any = {
    page,
    limit,
    ...filters,
  };
  if (sortBy) grpcPayload.sortBy = sortBy;
  if (sortOrder) grpcPayload.sortOrder = sortOrder;
  if (searchTerm) grpcPayload.searchTerm = searchTerm;
  if (dropdown !== undefined) grpcPayload.dropdown = dropdown;

     const res: any = await firstValueFrom(
    this.grpcService.ListGeneralFinancerListMaster(grpcPayload)
  );
  const total = res.total ?? res.totalItems ?? 0;

  return {
    items: res.items ?? [],
    total,
    currentPage: res.currentPage ?? page,
    totalPages: res.totalPages ?? Math.ceil(total / limit),
    limit,
  };
}

   async updateGeneralFinancerListMaster(dto: UpdateGeneralFinancerListDto & { id: string },meta?: any) {
     return await firstValueFrom(this.grpcService.updateGeneralFinancerListMaster({ ...dto, meta }));
   }
 
   async deleteGeneralFinancerListMaster(dto: DeleteDto,meta?: Record<string, any>) {
     return await firstValueFrom(
       this.grpcService.deleteGeneralFinancerListMaster({ ids: dto.ids,meta })
     );
   }
   
  async GeneralFinancerListMasterSearch(searchDto: SearchGeneralFinancerListDto) {
     return await firstValueFrom(
       this.grpcService.SearchGeneralFinancerListMaster(searchDto)
     );
 
   }
}
