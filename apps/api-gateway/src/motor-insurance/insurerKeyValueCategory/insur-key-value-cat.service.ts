import { Injectable, OnModuleInit, Inject } from '@nestjs/common';
import type { ClientGrpc } from '@nestjs/microservices';
import { Observable, firstValueFrom } from 'rxjs';
import { CreateInsurerKeyValueCategoryDto, UpdateInsurerKeyValueCategoryDto } from '../dtos/insurer-key-value-category.dto';
import { InsurerKeyValueCategory } from '../interfaces/insurer-key-value-category.interface';

interface insurKeyValCat {
  CreateInsurerKeyValueCategory(
    data: CreateInsurerKeyValueCategoryDto,meta?: Record<string, any>
  ): Observable<InsurerKeyValueCategory>;

  GetInsurerKeyValueCategory(
    data: { id: string,meta?: Record<string, any> }
  ): Observable<InsurerKeyValueCategory>;

  ListInsurerKeyValueCategories(
    data: { page: number; limit: number; filters?: Record<string, string> }
  ): Observable<{
    items: InsurerKeyValueCategory[];
    totalItems: number;
    currentPage: number;
    totalPages: number;
  }>;

  UpdateInsurerKeyValueCategory(
    data: { id: string,meta?: Record<string, any> } & UpdateInsurerKeyValueCategoryDto
  ): Observable<InsurerKeyValueCategory>;

  DeleteInsurerKeyValueCategory(
    data: { ids: string[],meta?: Record<string, any> }
  ): Observable<{ deleted: number; ids: string[] }>;
}

@Injectable()
export class InsuranceKeyValueCatService implements OnModuleInit {
  private grpcService: insurKeyValCat;

  constructor(@Inject('MOTOR_INSURANCE') private readonly client: ClientGrpc) {}

  onModuleInit() {
    this.grpcService = this.client.getService<insurKeyValCat>('MotorInsuranceService');
  }

  async createInsKeyvalue(dto: CreateInsurerKeyValueCategoryDto,meta?: Record<string, any>) {
    const payload = { ...dto, meta };  
    return await firstValueFrom(this.grpcService.CreateInsurerKeyValueCategory(payload));
  }

  async findByIdInskeyValue(id: string,meta?: Record<string, any>) {
    return await firstValueFrom(this.grpcService.GetInsurerKeyValueCategory({ id,meta }));
  }

  async updateInsKeyValue(dto: UpdateInsurerKeyValueCategoryDto & { id: string },meta?: any) {
    return await firstValueFrom(this.grpcService.UpdateInsurerKeyValueCategory({ ...dto, meta }));
  }

  async listInsurerKeyValue(pagination: any) {
    const filtersMap: Record<string, string> = {};
    if (pagination.searchTerm) filtersMap.searchTerm = pagination.searchTerm;
    if (pagination.sortBy) filtersMap.sortBy = pagination.sortBy;
    if (pagination.sortOrder) filtersMap.sortOrder = pagination.sortOrder;
    if (pagination.isActive !== undefined) filtersMap.isActive = String(pagination.isActive);
    if (pagination.dropdown !== undefined) filtersMap.dropdown = String(pagination.dropdown);
      if (pagination.gInsurerId) filtersMap.gInsurerId = pagination.gInsurerId;

    const grpcPayload = {
      page: pagination.page || 1,
      limit: pagination.limit || 10,
      filters: filtersMap,
    };

    const res = await firstValueFrom(this.grpcService.ListInsurerKeyValueCategories(grpcPayload));
    return {
      items: res.items || [],
      total: res.totalItems || 0,
      currentPage: res.currentPage || pagination.page,
      totalPages: res.totalPages || 1,
    };
  }

  async deleteInsKeyValue(ids: string[],meta?: Record<string, any>) {
    return await firstValueFrom(this.grpcService.DeleteInsurerKeyValueCategory({ ids,meta }));
  }
}