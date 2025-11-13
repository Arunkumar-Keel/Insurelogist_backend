import { Inject, Injectable } from '@nestjs/common';
import { CreateApiEngineKeyValueStoreDto, ListApiEngineKeyValueStoreDto, UpdateApiEngineKeyValueStoreDto } from './dto/key-value-store.dto';
import { firstValueFrom, Observable } from 'rxjs';
import { ApiEngineKeyValueStore } from './interface/api-engine-key-value-store.interface';
import type { ClientGrpc } from '@nestjs/microservices';
import { DeleteDto } from '@app/shared/dtos/pagination.dto';

interface IApiEngineServiceGrpc {

  createApiEngineKeyValueStore(data: CreateApiEngineKeyValueStoreDto): Observable<ApiEngineKeyValueStore>;
  listApiEngineKeyValueStore(data: {}): Observable<{ items: ApiEngineKeyValueStore[] }>;
  getApiEngineKeyValueStore(data: { id: string }): Observable<ApiEngineKeyValueStore>;
  listApiEngineKeyValueStore(data: { page: number; limit: number }): Observable<{
    items: ListApiEngineKeyValueStoreDto[];
    totalItems: number;
    currentPage: number;
    totalPages: number;
  }>;
  updateApiEngineKeyValueStore(data: { id: string } & UpdateApiEngineKeyValueStoreDto): Observable<ApiEngineKeyValueStore>;
  deleteApiEngineKeyValueStore(data: { ids: string[] }): Observable<{}>;
}

@Injectable()
export class ApiEngineKeyValueStoreService {
  private grpcService: IApiEngineServiceGrpc;

  constructor(@Inject('API_ENGINE') private readonly client: ClientGrpc) { }

  onModuleInit() {
    this.grpcService = this.client.getService<IApiEngineServiceGrpc>('ApiEngineService');
  }

  async createApiEngineKeyValueStore(dto: CreateApiEngineKeyValueStoreDto) {
    const payload = {
      ...dto,
      metadata: JSON.stringify(dto.metadata || {}),
      active: dto.isActive ?? true
    };

    return await firstValueFrom(
      this.grpcService.createApiEngineKeyValueStore(payload),
    );
  }


  async getApiEngineKeyValueStore(id: string) {
    return await firstValueFrom(this.grpcService.getApiEngineKeyValueStore({ id }));
  }

  async listApiEngineKeyValueStore(pagination: {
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
      this.grpcService.listApiEngineKeyValueStore(grpcPayload)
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

  async updateApiEngineKeyValueStore(dto: UpdateApiEngineKeyValueStoreDto & { id: string }) {
    const payload = {
      ...dto,
      metadata: JSON.stringify(dto.metadata || {}),

    };
    return await firstValueFrom(this.grpcService.updateApiEngineKeyValueStore(payload));
  }

  async deleteApiEngineKeyStoreCategory(dto: DeleteDto) {
    return await firstValueFrom(
      this.grpcService.deleteApiEngineKeyValueStore({ ids: dto.ids })
    );
  }

}
