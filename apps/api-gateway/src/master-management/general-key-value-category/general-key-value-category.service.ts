import { Inject, Injectable } from '@nestjs/common';
import { firstValueFrom, Observable } from 'rxjs';
import { CreateGeneralKeyValueCategoryDto, UpdateGeneralKeyValueCategoryDto } from './dto/general-key-value-category.dto';
import { GeneralkeyValueCategory } from './interface/general-key-value-category.interface';
import type { ClientGrpc } from '@nestjs/microservices';
import { ListGeneralCoverageParams } from '../coverage/interface/general-coverage.interface';
import { DeleteDto } from '@app/shared/dtos/pagination.dto';

interface IMasterManagementServiceGrpc {
  createGeneralKeyValueCategory(
    data: CreateGeneralKeyValueCategoryDto,
    meta?: Record<string, any>
  ): Observable<GeneralkeyValueCategory>;
  getGeneralKeyValueCategory(data: {
    id: string;
    meta?: Record<string, any>;
  }): Observable<GeneralkeyValueCategory>;
  listGeneralKeyValueCategory(data: {
    page: number;
    limit: number;
  }): Observable<{
    items: GeneralkeyValueCategory[];
    total: number;
    currentPage: number;
    page: number;
  }>;
  getGeneralKeyValueCategoryProduct(data: {
    code: string;
    meta?: Record<string, any>;
    maxDepth?: number;
  }): Observable<GeneralkeyValueCategory>;
  updateGeneralKeyValueCategory(
    data: {
      id: string;
      meta?: Record<string, any>;
    } & UpdateGeneralKeyValueCategoryDto
  ): Observable<GeneralkeyValueCategory>;
  deleteGeneralKeyValueCategory(data: {
    ids: string[];
    meta?: Record<string, any>;
  }): Observable<{}>;
}
@Injectable()
export class GeneralKeyValueCategoryService {
  private grpcService: IMasterManagementServiceGrpc;

  constructor(
    @Inject("MASTER_MANAGEMENT") private readonly client: ClientGrpc
  ) {}

  onModuleInit() {
    this.grpcService = this.client.getService<IMasterManagementServiceGrpc>(
      "MasterManagementService"
    );
  }

  async createGeneralKeyValueCategory(
    dto: CreateGeneralKeyValueCategoryDto,
    meta?: Record<string, any>
  ) {
    const payload = { ...dto, meta };
    return await firstValueFrom(
      this.grpcService.createGeneralKeyValueCategory(payload)
    );
  }

  async getGeneralKeyValueCategory(id: string, meta?: Record<string, any>) {
    return await firstValueFrom(
      this.grpcService.getGeneralKeyValueCategory({ id, meta })
    );
  }
  async listGeneralKeyValueCategory(pagination: ListGeneralCoverageParams) {
    const {
      page = 1,
      limit = 10,
      filters = {},
      sortBy = "createdAt",
      sortOrder = "desc",
      searchTerm,
      dropdown = false,
    } = pagination;

    // Build gRPC payload including filters, sorting, search, and dropdown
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
      this.grpcService.listGeneralKeyValueCategory(grpcPayload)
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

  async updateGeneralKeyValueCategory(
    dto: UpdateGeneralKeyValueCategoryDto & { id: string },
    meta?: any
  ) {
    return await firstValueFrom(
      this.grpcService.updateGeneralKeyValueCategory({ ...dto, meta })
    );
  }

  async deleteGeneralKeyValueCategory(
    dto: DeleteDto,
    meta?: Record<string, any>
  ) {
    return await firstValueFrom(
      this.grpcService.deleteGeneralKeyValueCategory({ ids: dto.ids, meta })
    );
  }

  async getGeneralKeyValueCategoryProduct(
    code: string,
    meta?: Record<string, any>,
    maxDepth?: number,
  ) {
    let result = await firstValueFrom(
      this.grpcService.getGeneralKeyValueCategoryProduct({
        code,
        meta,
        maxDepth
      })
    );
    return result;
  }
}
