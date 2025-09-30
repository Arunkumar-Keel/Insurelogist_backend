import { Inject, Injectable } from '@nestjs/common';
import { CreateGeneralKeyValueStoreDto, SearchGeneralKeyValueStoreDto,UpdateGeneralKeyValueStoreDto } from './dto/general-key-value-store.dto';
import { GeneralKeyValueStore } from './interface/general-key-value-store';
import { firstValueFrom, Observable } from 'rxjs';
import type { ClientGrpc } from '@nestjs/microservices';

interface IMasterManagementServiceGrpc {

createGeneralKeyValueStore(data: CreateGeneralKeyValueStoreDto): Observable<GeneralKeyValueStore>;
  listGeneralKeyValueStore(data: {}): Observable<{ items: GeneralKeyValueStore[] }>;
  getGeneralKeyValueStore(data: { id: string }): Observable<GeneralKeyValueStore>;
  listGeneralKeyValueStoreAll(data: { page: number; limit: number; categoryId?: string; keyName?: string; }): Observable<{ items: GeneralKeyValueStore[]; total: number; }>;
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
 
   async listGeneralKeyValueStoreAll(page = 1, limit = 10, categoryId?: string, keyName?: string) {
     return await firstValueFrom(
       this.grpcService.listGeneralKeyValueStoreAll({ page, limit, categoryId, keyName })
     );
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
