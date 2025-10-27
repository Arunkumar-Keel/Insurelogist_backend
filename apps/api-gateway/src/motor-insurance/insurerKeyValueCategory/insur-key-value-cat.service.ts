import { Injectable, OnModuleInit, Inject } from '@nestjs/common';
import type { ClientGrpc } from '@nestjs/microservices';
import { Observable, firstValueFrom } from 'rxjs';
import { CreateInsurerKeyValueCategoryDto, UpdateInsurerKeyValueCategoryDto } from '../dtos/insurer-key-value-category.dto';
import { InsurerKeyValueCategory } from '../interfaces/insurer-key-value-category.interface';

interface insurKeyValCat {
  createInsurerKeyValueCategory(
    data: CreateInsurerKeyValueCategoryDto
  ): Observable<InsurerKeyValueCategory>;

  getInsurerKeyValueCategory(
    data: { id: string }
  ): Observable<InsurerKeyValueCategory>;

  listInsurerKeyValueCategories(
    data: { page: number; limit: number; filters?: Record<string, string> }
  ): Observable<{
    items: InsurerKeyValueCategory[];
    totalItems: number;
    currentPage: number;
    totalPages: number;
  }>;

  updateInsurerKeyValueCategory(
    data: { id: string } & UpdateInsurerKeyValueCategoryDto
  ): Observable<InsurerKeyValueCategory>;

  deleteInsurerKeyValueCategory(
    data: { ids: string[] }
  ): Observable<{ deleted: number; ids: string[] }>;
}

@Injectable()
export class InsuranceKeyValueCatService implements OnModuleInit {
  private grpcService: insurKeyValCat;

  constructor(@Inject('MOTOR_INSURANCE') private readonly client: ClientGrpc) {}

  onModuleInit() {
    this.grpcService = this.client.getService<insurKeyValCat>('MotorInsuranceService');
  }

  async createInsKeyvalue(dto: CreateInsurerKeyValueCategoryDto) {
    return await firstValueFrom(this.grpcService.createInsurerKeyValueCategory(dto));
  }

  async findByIdInskeyValue(id: string) {
    return await firstValueFrom(this.grpcService.getInsurerKeyValueCategory({ id }));
  }

  async updateInsKeyValue(dto: UpdateInsurerKeyValueCategoryDto & { id: string }) {
    return await firstValueFrom(this.grpcService.updateInsurerKeyValueCategory(dto));
  }

  async listInsurerKeyValue(pagination: any) {
    const filtersMap: Record<string, string> = {};
    if (pagination.searchTerm) filtersMap.searchTerm = pagination.searchTerm;
    if (pagination.sortBy) filtersMap.sortBy = pagination.sortBy;
    if (pagination.sortOrder) filtersMap.sortOrder = pagination.sortOrder;
    if (pagination.active !== undefined) filtersMap.active = String(pagination.active);
    if (pagination.dropdown !== undefined) filtersMap.dropdown = String(pagination.dropdown);

    const grpcPayload = {
      page: pagination.page || 1,
      limit: pagination.limit || 10,
      filters: filtersMap,
    };

    const res = await firstValueFrom(this.grpcService.listInsurerKeyValueCategories(grpcPayload));
    return {
      items: res.items || [],
      total: res.totalItems || 0,
      currentPage: res.currentPage || pagination.page,
      totalPages: res.totalPages || 1,
    };
  }

  async deleteInsKeyValue(ids: string[]) {
    return await firstValueFrom(this.grpcService.deleteInsurerKeyValueCategory({ ids }));
  }
}