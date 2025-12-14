import { Inject, Injectable } from '@nestjs/common';
import { CreateMotorKeyValueCategoryDto, UpdateMotorKeyValueCategoryDto } from './dto/motor-key-value-category.dto';
import { firstValueFrom, Observable } from 'rxjs';
import { CategorykeyValue } from '../interfaces/motor-category-key-value.interface';
import type { ClientGrpc } from '@nestjs/microservices';
import { ListGeneralCoverageParams } from '../coverage/interface/general-coverage.interface';
import { DeleteDto } from '@app/shared/dtos/pagination.dto';

interface IMasterManagementServiceGrpc {
  createKeyValueCategory(data: CreateMotorKeyValueCategoryDto,meta?: Record<string, any>): Observable<CategorykeyValue>;
  listCategoryKeyValue(data: {}): Observable<{ items: CategorykeyValue[] }>;
  getCategoryKeyValue(data: { id: string,meta?: Record<string, any> }): Observable<CategorykeyValue>;
  listCategoryValue(data: { page: number; limit: number }): Observable<{
    items: CategorykeyValue[];
    total: number;
    currentPage: number;
    page: number;
  }>;
  updateCategoryKeyValue(data: { id: string,meta?: Record<string, any> } & UpdateMotorKeyValueCategoryDto): Observable<CategorykeyValue>;
  deleteCategoryKeyValue(data: { ids: string[],meta?: Record<string, any> }): Observable<{}>;

}
@Injectable()
export class MotorKeyValueCategoryService {
  private grpcService: IMasterManagementServiceGrpc;

  constructor(@Inject('MASTER_MANAGEMENT') private readonly client: ClientGrpc) { }

  onModuleInit() {
    this.grpcService = this.client.getService<IMasterManagementServiceGrpc>('MasterManagementService');
  }
  
  async createCategory(dto: CreateMotorKeyValueCategoryDto,meta?: Record<string, any>) {
          const payload = { ...dto, meta };  

    return await firstValueFrom(this.grpcService.createKeyValueCategory(payload));

  }

  async getCategoryKeyValue(id: string,meta?: Record<string, any>) {
    return await firstValueFrom(this.grpcService.getCategoryKeyValue({ id ,meta}));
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

  async updateCategoryKeyValue(dto: UpdateMotorKeyValueCategoryDto & { id: string },meta?: any) {
    return await firstValueFrom(this.grpcService.updateCategoryKeyValue({ ...dto, meta }));
  }


  async deleteCategoryValue(dto: DeleteDto,meta?: Record<string, any>) {
    return await firstValueFrom(
      this.grpcService.deleteCategoryKeyValue({ ids: dto.ids,meta})
    );
  }

}
