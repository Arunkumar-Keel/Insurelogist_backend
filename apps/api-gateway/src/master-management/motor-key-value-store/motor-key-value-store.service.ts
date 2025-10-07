import { Inject, Injectable } from '@nestjs/common';
import { firstValueFrom, Observable } from 'rxjs';
import { CreateKeyValueStoreDto, ListKeyValueStoreDto, SearchCategoryDto, UpdateKeyValueStoreDto } from './dto/motor-key-value-store.dto'
import { KeyValueStore } from './interface/key-value-store.interface';
import type { ClientGrpc } from '@nestjs/microservices';

interface IMasterManagementServiceGrpc {

createKeyValueStore(data: CreateKeyValueStoreDto): Observable<KeyValueStore>;
  listKeyValueStore(data: {}): Observable<{ items: KeyValueStore[] }>;
  getKeyValueStore(data: { id: string }): Observable<KeyValueStore>;
 listKeyValueStorePaginated(data: { page: number; limit: number }): Observable<{
  items: ListKeyValueStoreDto[];
  totalItems: number;
  currentPage: number;
  totalPages: number;
}>;

  updateKeyValueStore(data: { id: string } & UpdateKeyValueStoreDto): Observable<KeyValueStore>;
  deleteKeyValueStore(data: { id: string }): Observable<{}>;
  keyValueStoreSearch(data: SearchCategoryDto): Observable<{ items: SearchCategoryDto[]; total: number }>;

}
@Injectable()
export class MotorKeyValueStoreService {
   private grpcService: IMasterManagementServiceGrpc;
        
          constructor(@Inject('MASTER_MANAGEMENT') private readonly client: ClientGrpc) { }
        
          onModuleInit() {
            this.grpcService = this.client.getService<IMasterManagementServiceGrpc>('MasterManagementService');
          }
   async createKeyValueStore(dto: CreateKeyValueStoreDto) {
      return await firstValueFrom(this.grpcService.createKeyValueStore(dto));
  
    }
    async listKeyValueStore() {
      const res = await firstValueFrom(this.grpcService.listKeyValueStore({}));
      return res.items;
    }
  
    async getKeyValueStore(id: string) {
      return await firstValueFrom(this.grpcService.getKeyValueStore({ id }));
    }
  
   async listKeyValueStorePaginated(pagination: { page: number; limit: number }) {
  return await firstValueFrom(
    this.grpcService.listKeyValueStorePaginated({
      page: pagination.page,
      limit: pagination.limit,
    }),
  );
}

    async updateKeyValueStore(dto: UpdateKeyValueStoreDto & { id: string }) {
      return await firstValueFrom(this.grpcService.updateKeyValueStore(dto));
    }
  
   
  
  
   
    async deleteKeyValueStore(id: string) {
      return await firstValueFrom(
        this.grpcService.deleteKeyValueStore({ id })
      );
    }
  
    async keyValueStoreSearch(searchDto: SearchCategoryDto) {
      return await firstValueFrom(
        this.grpcService.keyValueStoreSearch(searchDto)
      );
  
    }
   
  
}
