import { Inject, Injectable } from '@nestjs/common';
import { CreateGeneralKeyValueStoreDto, ListGeneralKeyValueStoreDto, SearchGeneralKeyValueStoreDto,UpdateGeneralKeyValueStoreDto } from './dto/general-key-value-store.dto';
import { GeneralKeyValueStore } from './interface/general-key-value-store';
import { firstValueFrom, Observable } from 'rxjs';
import type { ClientGrpc } from '@nestjs/microservices';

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
  deleteGeneralKeyValueStore(data: { id: string }): Observable<{}>;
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
 
  async listGeneralKeyValueStoreAll(pagination: { page: number; limit: number; filters?: Record<string, any> }) {
  const { page, limit, filters = {} } = pagination;
  const res = await firstValueFrom(
    this.grpcService.listGeneralKeyValueStoreAll({
      page,
      limit,
      ...filters, 
    })
  );
    
  const total = (res as any).total !== undefined ? (res as any).total : res.totalItems || 0;
  return {
    items: res.items || [],
    total: total,
    currentPage: res.currentPage || page,
    totalPages: res.totalPages || Math.ceil(total / limit),
    limit,
  };
}

   async updateGeneralKeyValueStore(dto: UpdateGeneralKeyValueStoreDto & { id: string }) {
     return await firstValueFrom(this.grpcService.updateGeneralKeyValueStore(dto));
   }
 
   async deleteGeneralKeyStoreCategory(id: string) {
     return await firstValueFrom(
       this.grpcService.deleteGeneralKeyValueStore({ id })
     );
   }
   
  async GeneralkeyValueStoreSearch(searchDto: SearchGeneralKeyValueStoreDto) {
     return await firstValueFrom(
       this.grpcService.GeneralKeyValueStoreSearch(searchDto)
     );
 
   }
}
