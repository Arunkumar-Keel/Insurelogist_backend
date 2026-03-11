import { Inject, Injectable } from '@nestjs/common';
import { CreateSchemaDependencyDto, UpdateSchemaDependencyDto } from './dto/schema-dependency.dto';
import { SchemaDependency } from './interface/schema-dependency.interface';
import { firstValueFrom, Observable } from 'rxjs';
import { DeleteDto } from '@app/shared/dtos/pagination.dto';
import type { ClientGrpc } from '@nestjs/microservices';

interface IApiEngineServiceGrpc {

  createSchemaDependency(data: CreateSchemaDependencyDto,meta?: Record<string, any>): Observable<SchemaDependency>;
  getSchemaDependency(data: { id: string ,meta?: Record<string, any>}): Observable<SchemaDependency>;
  updateSchemaDependency(data: { id: string,meta?: Record<string, any> } & UpdateSchemaDependencyDto): Observable<SchemaDependency>;
  deleteSchemaDependency(data: { ids: string[],meta?: Record<string, any> }): Observable<{}>;
  listSchemaDependency(data: { page: number; limit: number }): Observable<{
    items: SchemaDependency[];
    total: number;
    currentPage: number;
    page: number;
  }>;
}

@Injectable()
export class SchemaDependencyService {
  private grpcService: IApiEngineServiceGrpc;

  constructor(@Inject('API_ENGINE') private readonly client: ClientGrpc) { }

  onModuleInit() {
    this.grpcService = this.client.getService<IApiEngineServiceGrpc>('ApiEngineService');
  }
  async createSchemaDependency(dto: CreateSchemaDependencyDto,meta?: Record<string, any>) {
    return await firstValueFrom(this.grpcService.createSchemaDependency(dto,meta));
  }

  async getSchemaDependency(id: string,meta?: Record<string, any>) {
    return await firstValueFrom(this.grpcService.getSchemaDependency({ id ,meta}));
  }

  async updateSchemaDependency(dto: UpdateSchemaDependencyDto & { id: string },meta?: Record<string, any>) {
    const payload = {
      ...dto,
      meta
    };
    return await firstValueFrom(this.grpcService.updateSchemaDependency(payload));
  }

  async deleteSchemaDependency(dto: DeleteDto,meta?: Record<string, any>) {
    return await firstValueFrom(
      this.grpcService.deleteSchemaDependency({ ids: dto.ids ,meta})
    );
  }

  async listSchemaDependency(pagination: {
    page: number;
    limit: number;
    filters?: Record<string, any>;
    sortBy?: string;
    sortOrder?: "asc" | "desc";
    searchTerm?: string;
    dropdown?: boolean;
  }) {
    const {
      page,
      limit,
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
      this.grpcService.listSchemaDependency(grpcPayload)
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
}
