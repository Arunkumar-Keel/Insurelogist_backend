import { Inject, Injectable } from '@nestjs/common';
import { firstValueFrom, Observable } from 'rxjs';
import { RTOValue } from './interface/general-rto.interface';
import { CreateRTODto, ListRTODto, SearchGeneralRTODto, UpdateRTODto } from './dto/rto.dto';
import type { ClientGrpc } from '@nestjs/microservices';
import { DeleteDto } from '@app/shared/dtos/pagination.dto';

interface IMasterManagementServiceGrpc {
  CreateRTO(data: CreateRTODto,meta?: Record<string, any>): Observable<RTOValue>;
    ListRTO(data: { page: number; limit: number }): Observable<{
          items: ListRTODto[];
          totalItems: number;
          currentPage: number;
          totalPages: number;
        }>;
    GetRTO(data: { id: string,meta?: Record<string, any> }): Observable<RTOValue>;
    UpdateRTO(data: { id: string,meta?: Record<string, any> } & UpdateRTODto): Observable<RTOValue>;
    DeleteRTO(data: { ids: string[],meta?: Record<string, any> }): Observable<{}>;
    RTOSearch(data: SearchGeneralRTODto): Observable<{ items: SearchGeneralRTODto[]; total: number }>;
  
}
@Injectable()
export class RtoService {
   private grpcService: IMasterManagementServiceGrpc;    
          constructor(@Inject('MASTER_MANAGEMENT') private readonly client: ClientGrpc) { }
           onModuleInit() {
           this.grpcService = this.client.getService<IMasterManagementServiceGrpc>('MasterManagementService');
         }
  async createRTO(dto: CreateRTODto,meta?: Record<string, any>) {
    const payload = { ...dto, meta };  
    return await firstValueFrom(this.grpcService.CreateRTO(payload));
   }
 
 
 
   async getRTO(id: string,meta?: Record<string, any>) {
     return await firstValueFrom(this.grpcService.GetRTO({ id ,meta}));
   }
 async listRTO(pagination: {
  page: number;
  limit: number;
  filters?: Record<string, any>;
  sortBy?: string;
  sortOrder?: "asc" | "desc";
  searchTerm?: string;
  dropdown?: boolean;
}) {
  const { page, limit, filters = {}, sortBy, sortOrder, searchTerm, dropdown } = pagination;

  const grpcPayload: any = { page, limit, ...filters };

  if (sortBy) grpcPayload.sortBy = sortBy;
  if (sortOrder) grpcPayload.sortOrder = sortOrder;
  if (searchTerm) grpcPayload.searchTerm = searchTerm;
  if (dropdown !== undefined) grpcPayload.dropdown = dropdown;

  const res: any = await firstValueFrom(this.grpcService.ListRTO(grpcPayload));

  const total = res.total ?? res.totalItems ?? 0;

  return {
    items: res.items ?? [],
    total,
    currentPage: res.currentPage ?? page,
    totalPages: res.totalPages ?? Math.ceil(total / limit),
    limit,
  };
}

   async updateRTO(dto: UpdateRTODto & { id: string },meta?: any) {
     return await firstValueFrom(this.grpcService.UpdateRTO({ ...dto, meta }));
   }
 
   async deleteRTO(dto:DeleteDto,meta?: Record<string, any>) {
     return await firstValueFrom(
       this.grpcService.DeleteRTO({ ids: dto.ids,meta })
     );
   }
   async RTOSearch(searchDto: SearchGeneralRTODto) {
     return await firstValueFrom(
       this.grpcService.RTOSearch(searchDto)
     );
 
   }
}
