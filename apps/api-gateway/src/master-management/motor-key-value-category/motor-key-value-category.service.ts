import { Inject, Injectable } from '@nestjs/common';
import { CreateKeyValueCategoryDto, UpdateKeyValueCategoryDto } from '../dtos/motor-key-value.category.dto';
import { firstValueFrom, Observable } from 'rxjs';
import { CategorykeyValue } from '../interfaces/motor-category-key-value.interface';
import type { ClientGrpc } from '@nestjs/microservices';
import { ListGeneralCoverageParams } from '../coverage/interface/general-coverage.interface';
import { DeleteMotorKeyValueCategoryDto } from './dto/motor-key-value-category.dto';

interface IMasterManagementServiceGrpc {
  createKeyValueCategory(data: CreateKeyValueCategoryDto): Observable<CategorykeyValue>;
  listCategoryKeyValue(data: {}): Observable<{ items: CategorykeyValue[] }>;
  getCategoryKeyValue(data: { id: string }): Observable<CategorykeyValue>;
  listCategoryValue(data: { page: number; limit: number }): Observable<{
    items: CategorykeyValue[];
    total: number;
    currentPage: number;
    page: number;
  }>;
  updateCategoryKeyValue(data: { id: string } & UpdateKeyValueCategoryDto): Observable<CategorykeyValue>;
  deleteCategoryKeyValue(data: { ids: string[] }): Observable<{}>;

}
@Injectable()
export class MotorKeyValueCategoryService {
  private grpcService: IMasterManagementServiceGrpc;

  constructor(@Inject('MASTER_MANAGEMENT') private readonly client: ClientGrpc) { }

  onModuleInit() {
    this.grpcService = this.client.getService<IMasterManagementServiceGrpc>('MasterManagementService');
  }
  
  async createCategory(dto: CreateKeyValueCategoryDto) {
    return await firstValueFrom(this.grpcService.createKeyValueCategory(dto));

  }


  async getCategoryKeyValue(id: string) {
    return await firstValueFrom(this.grpcService.getCategoryKeyValue({ id }));
  }


  async listCategoryValue(pagination: ListGeneralCoverageParams) {
    const { page, limit, filters = {}, sortBy = "createdAt", sortOrder = "desc", searchTerm, dropdown = false } = pagination;

    const grpcPayload = { page, limit, sortBy, sortOrder, searchTerm, dropdown, ...filters };

    const res = await firstValueFrom(this.grpcService.listCategoryValue(grpcPayload));

    const total = res.total ?? 0;

    return {
      items: res.items || [],
      total,
      page: res.page ?? page,
      limit,
      totalPages: limit > 0 ? Math.ceil(total / limit) : 1,
    };
  }

  async updateCategoryKeyValue(dto: UpdateKeyValueCategoryDto & { id: string }) {
    return await firstValueFrom(this.grpcService.updateCategoryKeyValue(dto));
  }


  async deleteCategoryValue(dto: DeleteMotorKeyValueCategoryDto) {
    return await firstValueFrom(
      this.grpcService.deleteCategoryKeyValue({ ids: dto.ids })
    );
  }

}
