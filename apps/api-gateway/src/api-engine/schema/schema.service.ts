import { Inject, Injectable } from '@nestjs/common';
import { CreateSchemaDto, UpdateSchemaDto } from './dto/schema.dto';
import { firstValueFrom, Observable } from 'rxjs';
import { SchemaBase } from './interface/schema.interface';
import type { ClientGrpc } from '@nestjs/microservices';
import { DeleteDto } from '@app/shared/dtos/pagination.dto';

interface IApiEngineServiceGrpc {

  createSchema(data: CreateSchemaDto, meta?: Record<string, any>): Observable<SchemaBase>;
  getSchema(data: { id: string, meta?: Record<string, any> }): Observable<SchemaBase>;
  getSchemaResponse(data: { apiCategoryId: string, schemaTypeId: string }): Observable<SchemaBase>;

  updateSchema(data: { id: string, meta?: Record<string, any> } & UpdateSchemaDto): Observable<SchemaBase>;
  deleteSchema(data: { ids: string[], meta?: Record<string, any> }): Observable<{}>;
  listSchema(data: { page: number; limit: number }): Observable<{
    items: SchemaBase[];
    total: number;
    currentPage: number;
    page: number;
  }>;
}
@Injectable()
export class SchemaService {

  private grpcService: IApiEngineServiceGrpc;

  constructor(@Inject('API_ENGINE') private readonly client: ClientGrpc) { }

  onModuleInit() {
    this.grpcService = this.client.getService<IApiEngineServiceGrpc>('ApiEngineService');
  }
  async createSchema(dto: CreateSchemaDto, meta?: Record<string, any>) {
    const payload = {
      ...dto,
      jsonSchema: JSON.stringify(dto.jsonSchema),
      meta
    };
    return await firstValueFrom(this.grpcService.createSchema(payload));
  }

  async getSchema(id: string, meta?: Record<string, any>) {
    return await firstValueFrom(this.grpcService.getSchema({ id, meta }));
  }
  async getSchemaResponse(apiCategoryId: string, schemaTypeId: string) {
    return await firstValueFrom(this.grpcService.getSchemaResponse({ apiCategoryId, schemaTypeId }));
  }

  async updateSchema(dto: UpdateSchemaDto & { id: string }, meta?: Record<string, any>) {
    const payload = {
      ...dto,
      jsonSchema: JSON.stringify(dto.jsonSchema),
      meta
    };
    return await firstValueFrom(this.grpcService.updateSchema(payload));
  }

  async deleteSchema(dto: DeleteDto, meta?: Record<string, any>) {
    return await firstValueFrom(
      this.grpcService.deleteSchema({ ids: dto.ids, meta })
    );
  }

  async listSchema(pagination: {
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
      this.grpcService.listSchema(grpcPayload)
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
