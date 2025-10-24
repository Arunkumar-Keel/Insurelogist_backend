import { Inject, Injectable } from '@nestjs/common';
import { firstValueFrom, Observable } from 'rxjs';
import { CreateKeyValueStoreDto, ListKeyValueStoreDto, SearchCategoryDto, UpdateKeyValueStoreDto } from './dto/motor-key-value-store.dto'
import { KeyValueStore, ListKeyValueStoreParams } from './interface/key-value-store.interface';
import type { ClientGrpc } from '@nestjs/microservices';
import { DeleteDto } from '@app/shared/dtos/pagination.dto';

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
  deleteKeyValueStore(data: { ids: string[] }): Observable<{}>;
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
    this.grpcService.listKeyValueStorePaginated(grpcPayload)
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

  async updateKeyValueStore(dto: UpdateKeyValueStoreDto & { id: string }) {
    return await firstValueFrom(this.grpcService.updateKeyValueStore(dto));
  }

  async deleteKeyValueStore(dto: DeleteDto) {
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
