import { Controller } from '@nestjs/common';
import { GrpcMethod } from '@nestjs/microservices';
import {
  CreateInsurerKeyValueStoreDto,
  UpdateInsurerKeyValueStoreDto,
} from '../model/dtos/insurer-key-value-store.dto';
import { InsuranceKeyValueStoreService } from './insurer-key-value-store.service';

@Controller()
export class InsuranceKeyValueStoreController {
  constructor(private readonly storeService: InsuranceKeyValueStoreService) { }

  @GrpcMethod('MotorInsuranceService', 'CreateInsurerKeyValueStore')
  async createStore(data: CreateInsurerKeyValueStoreDto & { meta?: any }) {
    return this.storeService.createStore(data);
  }

  @GrpcMethod('MotorInsuranceService', 'GetInsurerKeyValueStore')
  async getStore(data: { id: string; meta?: any }) {
    return this.storeService.getStore(data.id, data.meta);
  }

  @GrpcMethod('MotorInsuranceService', 'GetInsurerKeyValueByPolicy')
  async getInsurerKeyValueStore(data: { baseKvsId: string; gInsurerId?: string }) {
    let result = await this.storeService.getPolicy(data.baseKvsId, data.gInsurerId);
    return result
  }

  @GrpcMethod('MotorInsuranceService', 'UpdateInsurerKeyValueStore')
  async updateStore(data: { id: string; meta?: any } & UpdateInsurerKeyValueStoreDto) {
    const { meta, ...dto } = data;
    return this.storeService.updateStore(dto, meta);
  }

  @GrpcMethod('MotorInsuranceService', 'ListInsurerKeyValueStores')
  async listStores(data: {
    page?: number;
    limit?: number;
    sortBy?: string;
    sortOrder?: 'asc' | 'desc';
    searchTerm?: string;
    gInsurerId?: string;
    categoryId?: string;
    code?: string;
    parentKeyId?: string;
    parent?: boolean;
    dropdown?: boolean;
    active?: boolean;
    deleted?: boolean;
    createdBy?: string;
    updatedBy?: string;
  }) {
    const page = data.page && data.page > 0 ? data.page : 0;
    const limit = data.limit && data.limit > 0 ? data.limit : 0;

    const result = await this.storeService.listStores(
      page,
      limit,
      data,
      data.sortBy || 'createdAt',
      data.sortOrder || 'desc',
      data.searchTerm,
      data.dropdown || false,
      data.parent || false,
    );

    return {
      items: result.items,
      totalItems: result.total,
      totalPages: result.totalPages,
      currentPage: result.currentPage,
      limit: result.limit,
    };
  }

  @GrpcMethod('MotorInsuranceService', 'DeleteInsurerKeyValueStore')
  async bulkDelete(data: { ids: string[], meta?: any }) {
    return this.storeService.bulkDeleteStores(data.ids, data.meta);
  }

  @GrpcMethod('MotorInsuranceService', 'ListInsurerFeatures')
  async listInsurerFeatures(data: {
    gInsurerId?: string;
    gProductId?: string;
    gSubProductId?: string;
    isHighlight?: boolean;
    isCrmFeature?: boolean;
    isActive?: boolean;
  }) {
    return this.storeService.listInsurerFeatures(data);
  }

  @GrpcMethod('MotorInsuranceService', 'ListInsurerSubProductVariants')
  async listInsurerSubProductVariants(data: {
    page?: number;
    limit?: number;
    gInsurerId?: string;
    gSubProductId?: string;
    isActive?: boolean;
    isDeleted?: boolean;
    sortBy?: string;
    sortOrder?: 'asc' | 'desc';
    id?: string;
  }) {
    return this.storeService.listInsurerSubProductVariants(data);
  }
}
