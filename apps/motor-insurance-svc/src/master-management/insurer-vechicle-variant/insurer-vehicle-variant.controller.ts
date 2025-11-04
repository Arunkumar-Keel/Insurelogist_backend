import { Controller } from '@nestjs/common';
import { GrpcMethod } from '@nestjs/microservices';
import { CreateInsurerVariantDto, UpdateInsurerVariantDto } from '../model/dtos/insurer-vehicle-variant.dto';
import { InsurerVariantService } from './insurer-vechicle-variant-service';

@Controller()
export class InsurerVariantController {
  constructor(private readonly variantService: InsurerVariantService) {}

  @GrpcMethod('MotorInsuranceService', 'CreateInsurerVariant')
  async createVariant(data: CreateInsurerVariantDto) {
    const create = await this.variantService.createVariant(data);
    return { variant: create };
  }

  @GrpcMethod('MotorInsuranceService', 'GetInsurerVariant')
  async getVariant(data: { id: string }) {
    const findById = await this.variantService.getVariant(data.id);
    return { variant: findById };
  }

  @GrpcMethod('MotorInsuranceService', 'UpdateInsurerVariant')
  async updateVariant(data: { id: string } & UpdateInsurerVariantDto) {
    const update = await this.variantService.updateVariant(data);
    return { variant: update };
  }

  @GrpcMethod('MotorInsuranceService', 'ListInsurerVariants')
  async listVariants(data: { page: number; limit: number; filters?: Record<string, string> }) {    
    const page = data.page || 1;
    const limit = data.limit || 10;
    console.log('data', data);
    
    const filterMap = data.filters || {};
    
    const servicePayload = {
      page,
      limit,
      searchTerm: filterMap.searchTerm,
      sortBy: filterMap.sortBy,
      sortOrder: (filterMap.sortOrder as 'asc' | 'desc') || 'desc',
      isActive: filterMap.isActive !== undefined ? filterMap.isActive === 'true' : undefined,
      dropdown: filterMap.dropdown ? filterMap.dropdown === 'true' : false,
      gInsurerId: filterMap.gInsurerId,
      mVariantId: filterMap.mVariantId,
      iModelId: filterMap.iModelId,
      iFuelTypeId: filterMap.iFuelTypeId,
      iBodyTypeId: filterMap.iBodyTypeId,
      iBodyStyleId: filterMap.iBodyStyleId,
      code: filterMap.code,
      name: filterMap.name,
      launchYear: filterMap.launchYear ? parseInt(filterMap.launchYear) : undefined,
      includeDeleted: filterMap.includeDeleted ? filterMap.includeDeleted === 'true' : false,
      createdBy: filterMap.createdBy,
      updatedBy: filterMap.updatedBy,
    };

    const { items, totalItems } = await this.variantService.listVariants(servicePayload);
    const totalPages = Math.ceil(totalItems / limit);

    return { items, totalItems, totalPages, currentPage: page };
  }

  @GrpcMethod('MotorInsuranceService', 'DeleteInsurerVariant')
  async deleteVariant(data: { ids: string[] }) {
    return this.variantService.deleteVariant(data.ids);
  }
}