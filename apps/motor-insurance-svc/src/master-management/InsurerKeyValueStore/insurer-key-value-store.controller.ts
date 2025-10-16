import { Controller } from '@nestjs/common';
import { GrpcMethod } from '@nestjs/microservices';
import { CreateInsurerKeyValueStoreDto, UpdateInsurerKeyValueStoreDto } from '../model/dtos/insurer-key-value-store.dto';
import { InsuranceKeyValueStoreService } from './insurer-key-value-store.service';

@Controller()
export class InsuranceKeyValueStoreController {
  constructor(private readonly storeService: InsuranceKeyValueStoreService) {}

  @GrpcMethod('MotorInsuranceService', 'CreateInsurerKeyValueStore')
  async createStore(data: CreateInsurerKeyValueStoreDto) {
    return this.storeService.createStore(data);
  }

  @GrpcMethod('MotorInsuranceService', 'GetInsurerKeyValueStore')
  async getStore(data: { id: string }) {
    return this.storeService.getStore(data.id);
  }

  @GrpcMethod('MotorInsuranceService', 'UpdateInsurerKeyValueStore')
  async updateStore(data: { id: string } & UpdateInsurerKeyValueStoreDto) {
    return this.storeService.updateStore(data);
  }

  @GrpcMethod('MotorInsuranceService', 'ListInsurerKeyValueStores')
async listStores(data: {
  page?: number;
  limit?: number;
  filters?: Record<string, any>;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
  searchTerm?: string;
  dropdown?: boolean;
  parent?: boolean;
}) {
  const page = data.page && data.page > 0 ? data.page : 1;
  const limit = data.limit && data.limit > 0 ? data.limit : 10;
  const { items, total, totalPages, currentPage } = await this.storeService.listStores(
    page,
    limit,
    data.filters || {},
    data.sortBy || 'createdAt',
    data.sortOrder || 'desc',
    data.searchTerm,
    data.dropdown || false,
    data.parent || false
  );
  console.log(items,"items")
  const response = {
    items,
    totalItems: total,
    totalPages,
    currentPage,
    limit,
  };
  return response;
}

  @GrpcMethod('MotorInsuranceService', 'DeleteInsurerKeyValueStore')
  async deleteStore(data: { id: string }) {
    return this.storeService.deleteStore(data.id);
  }
}
