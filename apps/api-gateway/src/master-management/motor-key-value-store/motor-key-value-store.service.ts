import { Inject, Injectable } from '@nestjs/common';
import { firstValueFrom, Observable } from 'rxjs';
import { CreateKeyValueStoreDto, DeleteMotorKeyValueStoreDto, ListKeyValueStoreDto, SearchCategoryDto, UpdateKeyValueStoreDto } from './dto/motor-key-value-store.dto'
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
  deleteKeyValueStore(data: { ids: string []}): Observable<{}>;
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
  
   async listKeyValueStorePaginated(pagination: { page: number;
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
    this.grpcService.listKeyValueStorePaginated(grpcPayload)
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

    async updateKeyValueStore(dto: UpdateKeyValueStoreDto & { id: string }) {
      return await firstValueFrom(this.grpcService.updateKeyValueStore(dto));
    }
  
   
  
  
   
    async deleteKeyValueStore(dto: DeleteMotorKeyValueStoreDto) {
      return await firstValueFrom(
        this.grpcService.deleteKeyValueStore({ ids: dto.ids })
      );
    }
  
    async keyValueStoreSearch(searchDto: SearchCategoryDto) {
      return await firstValueFrom(
        this.grpcService.keyValueStoreSearch(searchDto)
      );
  
    }
   
  
}
