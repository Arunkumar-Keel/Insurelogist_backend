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
  async listStores(data: { page: number; limit: number }) {
    const page = data.page || 1;
    const limit = data.limit || 10;

    const { items, totalItems } = await this.storeService.listStores(page, limit);
    const totalPages = Math.ceil(totalItems / limit);

    return { items, totalItems, totalPages, currentPage: page };
  }

  @GrpcMethod('MotorInsuranceService', 'DeleteInsurerKeyValueStore')
  async deleteStore(data: { id: string }) {
    return this.storeService.deleteStore(data.id);
  }
}
