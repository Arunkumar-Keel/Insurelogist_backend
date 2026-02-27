import { Inject, Injectable } from '@nestjs/common';
import { CreateHealthKeyValueCategoryDto, UpdateHealthKeyValueCategoryDto } from './dto/category.dto';
import { firstValueFrom, Observable } from 'rxjs';
import { CategorykeyValue } from './dto/category.interface';
import type { ClientGrpc } from '@nestjs/microservices';
import { ListGeneralCoverageParams } from '../coverage/interface/general-coverage.interface';
import { DeleteDto } from '@app/shared/dtos/pagination.dto';

interface IMasterManagementServiceGrpc {
  createHealthKeyValueCategory(data: CreateHealthKeyValueCategoryDto,meta?: Record<string, any>): Observable<CategorykeyValue>;
  listHealthCategoryKeyValue(data: {}): Observable<{ items: CategorykeyValue[] }>;
  getHealthCategoryKeyValue(data: { id: string,meta?: Record<string, any> }): Observable<CategorykeyValue>;
  listHealthCategoryValue(data: { page: number; limit: number }): Observable<{
    items: CategorykeyValue[];
    total: number;
    currentPage: number;
    page: number;
  }>;
  updateHealthCategoryKeyValue(data: { id: string,meta?: Record<string, any> } & UpdateHealthKeyValueCategoryDto): Observable<CategorykeyValue>;
  deleteHealthCategoryKeyValue(data: { ids: string[],meta?: Record<string, any> }): Observable<{}>;

}
@Injectable()
export class HealthKeyValueCategoryService {
  private grpcService: IMasterManagementServiceGrpc;

  constructor(@Inject('MASTER_MANAGEMENT') private readonly client: ClientGrpc) { }

  onModuleInit() {
    this.grpcService = this.client.getService<IMasterManagementServiceGrpc>('MasterManagementService');
  }
  
  async createCategory(dto: CreateHealthKeyValueCategoryDto,meta?: Record<string, any>) {
          const payload = { ...dto, meta };  

    return await firstValueFrom(this.grpcService.createHealthKeyValueCategory(payload));

  }

  async getCategoryKeyValue(id: string,meta?: Record<string, any>) {
    return await firstValueFrom(this.grpcService.getHealthCategoryKeyValue({ id ,meta}));
  }


  async listCategoryValue(pagination: ListGeneralCoverageParams) {
    const { page, limit, filters = {}, sortBy = "createdAt", sortOrder = "desc", searchTerm, dropdown = false } = pagination;

    const grpcPayload = { page, limit, sortBy, sortOrder, searchTerm, dropdown, ...filters };

    const res = await firstValueFrom(this.grpcService.listHealthCategoryValue(grpcPayload));

    const total = res.total ?? 0;

    return {
      items: res.items || [],
      total,
      page: res.page ?? page,
      limit,
      totalPages: limit > 0 ? Math.ceil(total / limit) : 1,
    };
  }

  async updateCategoryKeyValue(dto: UpdateHealthKeyValueCategoryDto & { id: string },meta?: any) {
    return await firstValueFrom(this.grpcService.updateHealthCategoryKeyValue({ ...dto, meta }));
  }


  async deleteCategoryValue(dto: DeleteDto,meta?: Record<string, any>) {
    return await firstValueFrom(
      this.grpcService.deleteHealthCategoryKeyValue({ ids: dto.ids,meta})
    );
  }

}
