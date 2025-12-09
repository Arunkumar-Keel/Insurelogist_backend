import { Inject, Injectable } from '@nestjs/common';
import { firstValueFrom, Observable } from 'rxjs';
import type { ClientGrpc } from '@nestjs/microservices';
import { DeleteDto } from '@app/shared/dtos/pagination.dto';
import { OrchestrationKeyValueStore } from './interface/orchestration-key-value-store.interface';
import { CreateOrchestrationKeyValueStoreDto, ListOrchestrationKeyValueStoreDto, UpdateOrchestrationKeyValueStoreDto } from './dto/key-value-store.dto';

interface IApiEngineServiceGrpc {

  createOrchestrationKeyValueStore(data: CreateOrchestrationKeyValueStoreDto,meta?: Record<string, any>): Observable<OrchestrationKeyValueStore>;
  listOrchestrationKeyValueStore(data: {}): Observable<{ items: OrchestrationKeyValueStore[] }>;
  getOrchestrationKeyValueStore(data: { id: string,meta?: Record<string, any> }): Observable<OrchestrationKeyValueStore>;
  listApiEngineKeyValueStore(data: { page: number; limit: number }): Observable<{
    items: ListOrchestrationKeyValueStoreDto[];
    totalItems: number;
    currentPage: number;
    totalPages: number;
  }>;
  updateOrchestrationKeyValueStore(data: { id: string ,meta?: Record<string, any>} & UpdateOrchestrationKeyValueStoreDto): Observable<OrchestrationKeyValueStore>;
  deleteOrchestrationKeyValueStore(data: { ids: string[],meta?: Record<string, any> }): Observable<{}>;
}

@Injectable()
export class OrchestrationKeyValueStoreService {
  private grpcService: IApiEngineServiceGrpc;

  constructor(@Inject('ORCHESTRATION_SVC') private readonly client: ClientGrpc) { }

  onModuleInit() {
    this.grpcService = this.client.getService<IApiEngineServiceGrpc>('OrchestrationService');
  }

  async createOrchestrationKeyValueStore(dto: CreateOrchestrationKeyValueStoreDto,meta?: Record<string, any>) {
    const payload = {
      ...dto,
      metadata: JSON.stringify(dto.metadata || {}),
      meta    };

    return await firstValueFrom(
      this.grpcService.createOrchestrationKeyValueStore(payload),
    );
  }


  async getOrchestrationKeyValueStore(id: string,meta?: Record<string, any>) {
    return await firstValueFrom(this.grpcService.getOrchestrationKeyValueStore({ id,meta }));
  }

  async listOrchestrationKeyValueStore(pagination: {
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
      this.grpcService.listOrchestrationKeyValueStore(grpcPayload)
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

  async updateOrchestrationKeyValueStore(dto: UpdateOrchestrationKeyValueStoreDto & { id: string },meta?: any) {
    const payload = {
      ...dto,
      metadata: JSON.stringify(dto.metadata ),
      

    };
    return await firstValueFrom(this.grpcService.updateOrchestrationKeyValueStore({ ...payload, meta }));
  }

  async deleteOrchestrationKeyStoreCategory(dto: DeleteDto,meta?: Record<string, any>) {
    return await firstValueFrom(
      this.grpcService.deleteOrchestrationKeyValueStore({ ids: dto.ids ,meta})
    );
  }

}
