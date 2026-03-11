import { Inject, Injectable } from '@nestjs/common';
import { firstValueFrom, Observable } from 'rxjs';
import {  CreateHealthKeyValueStoreDto, ListHealthKeyValueStoreDto, SearchCategoryDto, UpdateHealthKeyValueStoreDto } from './dto/key-value-store.dto'
import { KeyValueStore, ListKeyValueStoreParams } from './dto/key-value-store.interface';
import type { ClientGrpc } from '@nestjs/microservices';
import { DeleteDto } from '@app/shared/dtos/pagination.dto';

interface IMasterManagementServiceGrpc {

  createHealthKeyValueStore(data: CreateHealthKeyValueStoreDto,meta?: Record<string, any>): Observable<KeyValueStore>;
  getKeyHealthValueStore(data: { id: string,meta?: Record<string, any> }): Observable<KeyValueStore>;
  listKeyHealthValueStorePaginated(data: { page: number; limit: number }): Observable<{
    items: ListHealthKeyValueStoreDto[];
    totalItems: number;
    currentPage: number;
    totalPages: number;
  }>;

  updateHealthKeyValueStore(data: { id: string,meta?: Record<string, any> } & UpdateHealthKeyValueStoreDto): Observable<KeyValueStore>;
  deleteHealthKeyValueStore(data: { ids: string[],meta?: Record<string, any> }): Observable<{}>;
  healthKeyValueStoreSearch(data: SearchCategoryDto): Observable<{ items: SearchCategoryDto[]; total: number }>;
}
@Injectable()
export class HealthKeyValueStoreService {
  private grpcService: IMasterManagementServiceGrpc;

  constructor(@Inject('MASTER_MANAGEMENT') private readonly client: ClientGrpc) { }

  onModuleInit() {
    this.grpcService = this.client.getService<IMasterManagementServiceGrpc>('MasterManagementService');
  }

  async createKeyValueStore(dto: CreateHealthKeyValueStoreDto,meta?: Record<string, any>) {
   const payload = { ...dto, meta };  

    return await firstValueFrom(this.grpcService.createHealthKeyValueStore(payload));

  }

 

  async getKeyValueStore(id: string,meta?: Record<string, any>) {
    return await firstValueFrom(this.grpcService.getKeyHealthValueStore({ id ,meta}));
  }

 async listKeyValueStorePaginated(pagination: ListKeyValueStoreParams) {
  const {
    page,
    limit,
    filters = {},
    sortBy = 'createdAt',
    sortOrder = 'desc',
    searchTerm,
    dropdown = false,
  } = pagination;

  const grpcPayload = { page, limit, sortBy, sortOrder, searchTerm, dropdown, ...filters };

  const res: any = await firstValueFrom(
    this.grpcService.listKeyHealthValueStorePaginated(grpcPayload)
  );

  const total = res.total ?? 0;

  return {
  items: res.items || [],
  total,
  currentPage: res.page ?? page, 
  limit,
  totalPages: limit > 0 ? Math.ceil(total / limit) : 1,
};

}

  async updateKeyValueStore(dto: UpdateHealthKeyValueStoreDto & { id: string },meta?: any) {
    return await firstValueFrom(this.grpcService.updateHealthKeyValueStore({ ...dto, meta }));
  }

  async deleteKeyValueStore(dto: DeleteDto,meta?: Record<string, any>) {
    return await firstValueFrom(
      this.grpcService.deleteHealthKeyValueStore({ ids: dto.ids,meta })
    );
  }

  async keyValueStoreSearch(searchDto: SearchCategoryDto) {
    return await firstValueFrom(
      this.grpcService.healthKeyValueStoreSearch(searchDto)
    );

  }


}
