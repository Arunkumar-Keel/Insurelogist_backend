import { Controller } from '@nestjs/common';
import { GrpcMethod } from '@nestjs/microservices';
import { InsurerRegistryService } from './insurer-registry.service';
import { CreateInsurerRegistryDto, UpdateInsurerRegistryDto } from '../dtos/insurer-registry.dto';

@Controller()
export class InsurerRegistryController {
  constructor(private readonly insurerRegistryService: InsurerRegistryService) {}

  @GrpcMethod('ApiEngineService', 'CreateInsurerRegistry')
  async createInsurerRegistry(data: CreateInsurerRegistryDto) {
    return this.insurerRegistryService.createInsurerRegistry(data);
  }

  @GrpcMethod('ApiEngineService', 'GetInsurerRegistry')
  async getInsurerRegistry(data: { id: string }) {
    return this.insurerRegistryService.getInsurerRegistry(data.id);
  }

  @GrpcMethod('ApiEngineService', 'UpdateInsurerRegistry')
  async updateInsurerRegistry(data: { id: string } & UpdateInsurerRegistryDto) {
    return this.insurerRegistryService.updateInsurerRegistry(data);
  }

  @GrpcMethod('ApiEngineService', 'ListInsurerRegistries')
  async listInsurerRegistry(data: {
    page: number;
    limit: number;
    filters?: Record<string, string>;
  }) {
    const page = data.page || 1;
    const limit = data.limit || 10;
    const filterMap = data.filters || {};

    // Convert filters from string to typed values
    const servicePayload = {
      page,
      limit,
      searchTerm: filterMap.searchTerm,
      sortBy: filterMap.sortBy,
      sortOrder: (filterMap.sortOrder as 'asc' | 'desc') || 'desc',
      active: filterMap.active ? filterMap.active === 'true' : undefined,
      deleted: filterMap.deleted ? filterMap.deleted === 'true' : false,
      environment: filterMap.environment ? Number(filterMap.environment) : undefined,
      integrationStatus: filterMap.integrationStatus ? Number(filterMap.integrationStatus) : undefined,
      gInsurerId: filterMap.gInsurerId,
      createdBy: filterMap.createdBy,
      updatedBy: filterMap.updatedBy,
    };

    const { items, totalItems } = await this.insurerRegistryService.listInsurerRegistry(servicePayload);

    const totalPages = Math.ceil(totalItems / limit);

    return {
      items,
      totalItems,
      totalPages,
      currentPage: page,
    };
  }

  @GrpcMethod('ApiEngineService', 'DeleteInsurerRegistry')
  async deleteInsurerRegistry(data: { id: string }) {
    await this.insurerRegistryService.deleteInsurerRegistry(data.id);
    return {};
  }
}
