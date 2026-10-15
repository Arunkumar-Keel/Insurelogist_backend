import { Controller } from '@nestjs/common';
import { GrpcMethod } from '@nestjs/microservices';
import { CreateInsurerVariantDto, UpdateInsurerVariantDto } from '../model/dtos/insurer-vehicle-variant.dto';
import { InsurerVariantService } from './insurer-vechicle-variant-service';

@Controller()
export class InsurerVariantController {
  constructor(private readonly variantService: InsurerVariantService) { }

  @GrpcMethod('MotorInsuranceService', 'CreateInsurerVariant')
  async createVariant(data: CreateInsurerVariantDto & { meta?: any }) {
    const create = await this.variantService.createVariant(data);
    return { variant: create };
  }

  @GrpcMethod('MotorInsuranceService', 'GetInsurerVariant')
  async getVariant(payload: { id: string, meta?: any }) {
    const { id, meta } = payload;
    const findById = await this.variantService.getVariant(id, meta);
    return { variant: findById };
  }

  @GrpcMethod('MotorInsuranceService', 'GetInsurerVariantByInsurer')
  async getInsurerVariant(payload: { variantId: string; gInsurerId: string; fuelTypeId?: string }) {
    const { variantId, gInsurerId, fuelTypeId } = payload;
    const findById = await this.variantService.getInsurerVariant(variantId, gInsurerId, fuelTypeId);
    return findById ;
  }

  @GrpcMethod('MotorInsuranceService', 'UpdateInsurerVariant')
  async updateVariant(data: { id: string, meta?: any } & UpdateInsurerVariantDto) {
    const { id, meta, ...dto } = data;
    const update = await this.variantService.updateVariant(id, dto, meta);
    return { variant: update };
  }

  @GrpcMethod('MotorInsuranceService', 'ListInsurerVariants')
  async listVariants(data: { page: number; limit: number; filters?: Record<string, string>; dropdown?: boolean; }) {
    const page = data.page || 1;
    const limit = data.limit || 10;

    const filterMap = data.filters || {};
    const dropdown = data.dropdown !== undefined ? data.dropdown : false;
    const servicePayload = {
      page,
      limit,
      searchTerm: filterMap.searchTerm,
      sortBy: filterMap.sortBy,
      sortOrder: (filterMap.sortOrder as 'asc' | 'desc') || 'desc',
      isActive: filterMap.isActive !== undefined ? filterMap.isActive === 'true' : undefined,
      dropdown,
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
  async deleteVariant(data: { ids: string[], meta?: any }) {
    return this.variantService.deleteVariant(data.ids, data.meta);
  }
}