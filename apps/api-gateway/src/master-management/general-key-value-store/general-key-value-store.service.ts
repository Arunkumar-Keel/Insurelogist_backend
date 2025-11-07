import { Inject, Injectable } from '@nestjs/common';
import { CreateGeneralKeyValueStoreDto, ListGeneralKeyValueStoreDto, SearchGeneralKeyValueStoreDto,UpdateGeneralKeyValueStoreDto } from './dto/general-key-value-store.dto';
import { GeneralKeyValueStore } from './interface/general-key-value-store';
import { firstValueFrom, Observable } from 'rxjs';
import type { ClientGrpc } from '@nestjs/microservices';
import { DeleteDto } from '@app/shared/dtos/pagination.dto';

interface IMasterManagementServiceGrpc {

createGeneralKeyValueStore(data: CreateGeneralKeyValueStoreDto,meta?: Record<string, any>): Observable<GeneralKeyValueStore>;
  listGeneralKeyValueStore(data: {}): Observable<{ items: GeneralKeyValueStore[] }>;
  getGeneralKeyValueStore(data: { id: string,meta?: Record<string, any> }): Observable<GeneralKeyValueStore>;
  listGeneralKeyValueStoreAll(data: { page: number; limit: number }): Observable<{
      items: ListGeneralKeyValueStoreDto[];
      totalItems: number;
      currentPage: number;
      totalPages: number;
    }>;
  updateGeneralKeyValueStore(data: { id: string,meta?: Record<string, any> } & UpdateGeneralKeyValueStoreDto): Observable<GeneralKeyValueStore>;
  deleteGeneralKeyValueStore(data: { ids: string[],meta?: Record<string, any> }): Observable<{}>;
  GeneralKeyValueStoreSearch(data: SearchGeneralKeyValueStoreDto): Observable<{ items: SearchGeneralKeyValueStoreDto[]; total: number }>;
}
@Injectable()
export class GeneralKeyValueStoreService {
   private grpcService: IMasterManagementServiceGrpc;
    
      constructor(@Inject('MASTER_MANAGEMENT') private readonly client: ClientGrpc) { }
    
      onModuleInit() {
        this.grpcService = this.client.getService<IMasterManagementServiceGrpc>('MasterManagementService');
      }
    
  async createGeneralKeyValueStore(dto: CreateGeneralKeyValueStoreDto,meta?: Record<string, any>) {
      const payload = { ...dto, meta };  
     return await firstValueFrom(this.grpcService.createGeneralKeyValueStore(payload));
 
   }
   
  
 
   async getGeneralKeyValueStore(id: string,meta?: Record<string, any>) {
     return await firstValueFrom(this.grpcService.getGeneralKeyValueStore({ id,meta }));
   }
 
 async listGeneralKeyValueStoreAll(pagination: {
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

  const res: any = await firstValueFrom(
    this.grpcService.listGeneralKeyValueStoreAll(grpcPayload)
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


   async updateGeneralKeyValueStore(dto: UpdateGeneralKeyValueStoreDto & { id: string },meta?: any) {
     return await firstValueFrom(this.grpcService.updateGeneralKeyValueStore({ ...dto, meta }));
   }
 
   async deleteGeneralKeyStoreCategory(dto: DeleteDto,meta?: Record<string, any>) {
     return await firstValueFrom(
       this.grpcService.deleteGeneralKeyValueStore({  ids: dto.ids,meta })
     );
   }
   
  async GeneralkeyValueStoreSearch(searchDto: SearchGeneralKeyValueStoreDto) {
     return await firstValueFrom(
       this.grpcService.GeneralKeyValueStoreSearch(searchDto)
     );
 
   }
}
