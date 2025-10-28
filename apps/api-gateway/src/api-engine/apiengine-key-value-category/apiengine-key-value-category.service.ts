import { Inject, Injectable } from '@nestjs/common';
import { CreateApiEngineKeyValueCategoryDto, UpdateApiEngineKeyValueCategoryDto } from './dto/apiengine-key-value-category.dto';
import { firstValueFrom, Observable } from 'rxjs';
import { ApiEnginekeyValueCategory } from './interface/api-engine-key-value-category.interface';
import type { ClientGrpc } from '@nestjs/microservices';
import { DeleteDto } from '@app/shared/dtos/pagination.dto';


interface IApiEngineServiceGrpc {
  createApiEngineKeyValueCategory(data: CreateApiEngineKeyValueCategoryDto): Observable<ApiEnginekeyValueCategory>;
  getApiEngineKeyValueCategory(data: { id: string }): Observable<ApiEnginekeyValueCategory>;
  listApiEngineKeyValueCategory(data: { page: number; limit: number }): Observable<{
    items: ApiEnginekeyValueCategory[];
    total: number;
    currentPage: number;
    page: number;
  }>;
  updateApiEngineKeyValueCategory(data: { id: string } & UpdateApiEngineKeyValueCategoryDto): Observable<ApiEnginekeyValueCategory>;
  deleteApiEngineKeyValueCategory(data: { ids: string[] }): Observable<{}>;
}
@Injectable()
export class ApiengineKeyValueCategoryService {
  private grpcService: IApiEngineServiceGrpc;

  constructor(@Inject('API_ENGINE') private readonly client: ClientGrpc) { }

  onModuleInit() {
    this.grpcService = this.client.getService<IApiEngineServiceGrpc>('ApiEngineService');
  }
  async createApiEngineKeyValueCategory(dto: CreateApiEngineKeyValueCategoryDto) {
    return await firstValueFrom(this.grpcService.createApiEngineKeyValueCategory(dto));

  }


  async getApiEngineKeyValueCategory(id: string) {
    return await firstValueFrom(this.grpcService.getApiEngineKeyValueCategory({ id }));
  }
  async listApiEngineKeyValueCategory(pagination: {
    page: number;
    limit: number;
    filters?: Record<string, any>;
    sortBy?: string;
    sortOrder?: "asc" | "desc";
    searchTerm?: string;
    dropdown?: boolean;
  }) {
    const {
      page = 1,
      limit = 10,
      filters = {},
      sortBy = "createdAt",
      sortOrder = "desc",
      searchTerm,
      dropdown = false,
    } = pagination;

    const grpcPayload: any = {
      page,
      limit,
      sortBy,
      sortOrder,
      searchTerm,
      dropdown,
      ...filters,
    };
    const res = await firstValueFrom(
      this.grpcService.listApiEngineKeyValueCategory(grpcPayload)
    );
    const total = res.total ?? 0;
    return {
      items: res.items || [],
      total: total,
      currentPage: res.currentPage ?? page,
      totalPages: res.page ?? (limit ? Math.ceil(total / limit) : 0),
      limit,
    };
  }

  async updateApiEngineKeyValueCategory(dto: UpdateApiEngineKeyValueCategoryDto & { id: string }) {
    return await firstValueFrom(this.grpcService.updateApiEngineKeyValueCategory(dto));
  }

  async deleteApiEngineKeyValueCategory(dto: DeleteDto) {
    return await firstValueFrom(
      this.grpcService.deleteApiEngineKeyValueCategory({ ids: dto.ids })
    );
  }
}
