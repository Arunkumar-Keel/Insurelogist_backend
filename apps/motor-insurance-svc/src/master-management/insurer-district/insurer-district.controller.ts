import { Controller } from '@nestjs/common';
import { InsurerDistrictService } from './insurer-district.service';
import { GrpcMethod } from '@nestjs/microservices';
import { CreateInsurerDistrictDto, UpdateInsurerDistrictDto } from './dto/insurer-district.dto';

@Controller('insurer-district')
export class InsurerDistrictController {
  constructor(private readonly insurerDistrictService: InsurerDistrictService) {}

  @GrpcMethod('MotorInsuranceService', 'CreateInsurerDistrict')
  async createInsurerDistrict(data: CreateInsurerDistrictDto & { meta?: any }) {
    const created = await this.insurerDistrictService.createDistrict(data);
    return { district: created };
  }

  @GrpcMethod('MotorInsuranceService', 'GetInsurerDistrict')
  async getDistrict(payload: { id: string; meta?: any }) {
    const { id, meta } = payload;
    const getById = await this.insurerDistrictService.getDistrict(id, meta);
    return { district: getById };
  }

  @GrpcMethod('MotorInsuranceService', 'ListInsurerDistricts')
  async listDistricts(data: {
    page?: number;
    limit?: number;
    iStateId?: string;
    gInsurerId?: string;
    name?: string;
    code?: string;
    isActive?: boolean;
    isDeleted?: boolean;
    sortBy?: string;
    sortOrder?: string;
    searchTerm?: string;
    dropdown?: boolean;
  }) {
    const page = data.page || 1;
    const limit = data.limit || 10;

    const filters: Record<string, any> = {
      name: data.name,
      code: data.code,
      isActive: data.isActive,
      isDeleted: data.isDeleted,
      iStateId:data.iStateId,
    };
    const result = await this.insurerDistrictService.listDistricts(
      page,
      limit,
      data.iStateId,
      data.gInsurerId,
      filters,
      data.sortBy || 'name',
      (data.sortOrder as 'asc' | 'desc') || 'asc',
      data.searchTerm,
      data.dropdown || false
    );

    return {
      items: result.items,
      totalItems: result.total,
      totalPages: result.totalPages,
      currentPage: result.currentPage,
      limit: result.limit,
    };
  }

  @GrpcMethod('MotorInsuranceService', 'UpdateInsurerDistrict')
  async updateDistrict(data: { id: string; meta?: any } & UpdateInsurerDistrictDto) {
    const { id, meta, ...dto } = data;
    const update = await this.insurerDistrictService.updateDistrict(id, dto, meta);
    return { district: update };
  }

  @GrpcMethod('MotorInsuranceService', 'DeleteInsurerDistrict')
  async deleteDistrict(data: { ids: string[]; deletedBy?: string; meta?: any }) {
    const result = await this.insurerDistrictService.deleteDistrict(
      data.ids,
      data.deletedBy,
      data.meta
    );
    return result;
  }
}