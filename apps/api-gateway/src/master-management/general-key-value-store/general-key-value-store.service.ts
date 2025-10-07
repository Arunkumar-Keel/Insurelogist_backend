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
   
   async listGeneralKeyValueStore() {
     const res = await firstValueFrom(this.grpcService.listGeneralKeyValueStore({}));
     return res.items;
   }
 
   async getGeneralKeyValueStore(id: string) {
     return await firstValueFrom(this.grpcService.getGeneralKeyValueStore({ id }));
   }
 
   async listGeneralKeyValueStoreAll(pagination: { page: number; limit: number }) {
  const res = await firstValueFrom(
    this.grpcService.listGeneralKeyValueStoreAll({
      page: pagination.page,
      limit: pagination.limit,
    })
  );

  return {
    items: res.items || [],
    total: res.totalItems || 0,   
    currentPage: pagination.page,
    totalPages: Math.ceil((res.totalItems || 0) / pagination.limit), // calculate manually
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
