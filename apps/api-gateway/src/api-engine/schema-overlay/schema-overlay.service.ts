import { Inject, Injectable } from '@nestjs/common';
import { CreateSchemaOverlayDto, UpdateSchemaOverlayDto } from './dto/schema-overlay.dto';
import { firstValueFrom, Observable } from 'rxjs';
import { SchemaOverlay } from './interface/schemaoverlay.interface';
import type { ClientGrpc } from '@nestjs/microservices';
import { DeleteDto } from '@app/shared/dtos/pagination.dto';

interface IApiEngineServiceGrpc {
  createSchemaOverlay(data: CreateSchemaOverlayDto, meta?: Record<string, any>): Observable<SchemaOverlay>;
  getSchemaOverlay(data: { id: string, meta?: Record<string, any> }): Observable<SchemaOverlay>;
  listSchemaOverlay(data: { page: number; limit: number }): Observable<{
    items: SchemaOverlay[];
    total: number;
    currentPage: number;
    page: number;
  }>;
  updateSchemaOverlay(data: { id: string, meta?: Record<string, any> } & UpdateSchemaOverlayDto): Observable<SchemaOverlay>;
  deleteSchemaOverlay(data: { ids: string[], meta?: Record<string, any> }): Observable<{}>;
}
@Injectable()
export class SchemaOverlayService {
  private grpcService: IApiEngineServiceGrpc;

  constructor(@Inject('API_ENGINE') private readonly client: ClientGrpc) { }

  onModuleInit() {
    this.grpcService = this.client.getService<IApiEngineServiceGrpc>('ApiEngineService');
  }

  async createSchemaOverlay(dto: CreateSchemaOverlayDto, meta?: Record<string, any>) {
    const payload = {
      ...dto,
      overlaySchema: JSON.stringify(dto.overlaySchema),
      meta

    };
    return await firstValueFrom(this.grpcService.createSchemaOverlay(payload));

  }

  async getSchemaOverlay(id: string, meta?: Record<string, any>) {
    return await firstValueFrom(this.grpcService.getSchemaOverlay({ id, meta }));
  }
  async listSchemaOverlay(pagination: {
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
      this.grpcService.listSchemaOverlay(grpcPayload)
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

  async updateSchemaOverlay(dto: UpdateSchemaOverlayDto & { id: string }, meta?: Record<string, any>) {
    const payload = {
      ...dto,
      overlaySchema: JSON.stringify(dto.overlaySchema),
      meta
    };
    return await firstValueFrom(this.grpcService.updateSchemaOverlay(payload));
  }

  async deleteSchemaOverlay(dto: DeleteDto, meta?: Record<string, any>) {
    return await firstValueFrom(
      this.grpcService.deleteSchemaOverlay({ ids: dto.ids, meta })
    );
  }
}
