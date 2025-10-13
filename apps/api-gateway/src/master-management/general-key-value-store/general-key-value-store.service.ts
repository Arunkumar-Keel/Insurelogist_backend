import { Inject, Injectable } from '@nestjs/common';
import { CreateGeneralKeyValueStoreDto, ListGeneralKeyValueStoreDto, SearchGeneralKeyValueStoreDto,UpdateGeneralKeyValueStoreDto } from './dto/general-key-value-store.dto';
import { GeneralKeyValueStore } from './interface/general-key-value-store';
import { firstValueFrom, Observable } from 'rxjs';
import type { ClientGrpc } from '@nestjs/microservices';
import { DeleteGeneralKeyValueCategoryDto } from '../general-key-value-category/dto/general-key-value-category.dto';

interface IMasterManagementServiceGrpc {

createGeneralKeyValueStore(data: CreateGeneralKeyValueStoreDto): Observable<GeneralKeyValueStore>;
  listGeneralKeyValueStore(data: {}): Observable<{ items: GeneralKeyValueStore[] }>;
  getGeneralKeyValueStore(data: { id: string }): Observable<GeneralKeyValueStore>;
  listGeneralKeyValueStoreAll(data: { page: number; limit: number }): Observable<{
      items: ListGeneralKeyValueStoreDto[];
      totalItems: number;
      currentPage: number;
      totalPages: number;
    }>;
  updateGeneralKeyValueStore(data: { id: string } & UpdateGeneralKeyValueStoreDto): Observable<GeneralKeyValueStore>;
  deleteGeneralKeyValueStore(data: { ids: string[] }): Observable<{}>;
  GeneralKeyValueStoreSearch(data: SearchGeneralKeyValueStoreDto): Observable<{ items: SearchGeneralKeyValueStoreDto[]; total: number }>;
}
@Injectable()
export class GeneralKeyValueStoreService {
   private grpcService: IMasterManagementServiceGrpc;
    
      constructor(@Inject('MASTER_MANAGEMENT') private readonly client: ClientGrpc) { }
    
      onModuleInit() {
        this.grpcService = this.client.getService<IMasterManagementServiceGrpc>('MasterManagementService');
      }
    
  async createGeneralKeyValueStore(dto: CreateGeneralKeyValueStoreDto) {
     return await firstValueFrom(this.grpcService.createGeneralKeyValueStore(dto));
 
   }
   
  
 
   async getGeneralKeyValueStore(id: string) {
     return await firstValueFrom(this.grpcService.getGeneralKeyValueStore({ id }));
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


   async updateGeneralKeyValueStore(dto: UpdateGeneralKeyValueStoreDto & { id: string }) {
     return await firstValueFrom(this.grpcService.updateGeneralKeyValueStore(dto));
   }
 
   async deleteGeneralKeyStoreCategory(dto: DeleteGeneralKeyValueCategoryDto) {
     return await firstValueFrom(
       this.grpcService.deleteGeneralKeyValueStore({  ids: dto.ids })
     );
   }
   
  async GeneralkeyValueStoreSearch(searchDto: SearchGeneralKeyValueStoreDto) {
     return await firstValueFrom(
       this.grpcService.GeneralKeyValueStoreSearch(searchDto)
     );
 
   }
}
