import { Controller } from '@nestjs/common';
import { GrpcMethod } from '@nestjs/microservices';
import { InsurerVehicleBodyTypeService } from './Ins-veh-body-type.service';
import { CreateInsurerVehBodyTypeDto, UpdateInsurerVehBodyTypeDto } from '../model/dtos/insurer-veh-body-type.dto';

@Controller()
export class InsVehBodytypeController {
  constructor(private readonly bodyTypeService: InsurerVehicleBodyTypeService) { }

  @GrpcMethod('MotorInsuranceService', 'CreateInsVehBodyType')
  async createBodyType(data: CreateInsurerVehBodyTypeDto) {
    const created = await this.bodyTypeService.createVehicleBodyType(data);

    return { bodyType: created };
  }

  @GrpcMethod('MotorInsuranceService', 'GetInsVehBodyType')
  async getBodyType(data: { id: string }) {
    const fetched = await this.bodyTypeService.getVehicleBodyType(data.id);
    return { bodyType: fetched }

  }
 @GrpcMethod('MotorInsuranceService', 'GetInsurerBodyType')
  async getInsurerBodyType(data: { id: string,gInsurerId:string }) {
    const fetched = await this.bodyTypeService.getBodyType(data.id,data.gInsurerId);
    return  fetched 

  }
  @GrpcMethod('MotorInsuranceService', 'UpdateInsVehBodyType')
  async updateBodyType(data: { id: string } & UpdateInsurerVehBodyTypeDto) {
    const updated = await this.bodyTypeService.updateVehicleBodyType(data);
    return { bodyType: updated }
  }

  @GrpcMethod('MotorInsuranceService', 'ListInsVehBodyTypes')
  async listBodyType(data: { page: number; limit: number; filters?: Record<string, string>; }) {
    const page = data.page || 1;
    const limit = data.limit || 10;

    const filterMap = data.filters || {};
    const servicePayload = {
      page,
      limit,
      searchTerm: filterMap.searchTerm,
      sortBy: filterMap.sortBy,
      sortOrder: (filterMap.sortOrder as 'asc' | 'desc') || 'desc',
      isActive:
        filterMap.isActive !== undefined
          ? filterMap.isActive === 'true'
          : undefined, deleted: filterMap.deleted ? filterMap.deleted === 'true' : false,
      dropdown: filterMap.dropdown ? filterMap.dropdown === 'true' : false,
      createdBy: filterMap.createdBy,
      updatedBy: filterMap.updatedBy,
      gInsurerId: filterMap.gInsurerId,
      mBodyTypeId: filterMap.mBodyTypeId,
      code: filterMap.code,
    };

    const { items, totalItems } = await this.bodyTypeService.listVehicleBodyType(servicePayload);
    const totalPages = Math.ceil(totalItems / limit);

    return { items, totalItems, totalPages, currentPage: page };
  }

  @GrpcMethod('MotorInsuranceService', 'DeleteInsVehBodyType')
  async deleteBodyType(data: { ids: string[] }) {
    await this.bodyTypeService.deleteVehicleBodyType(data.ids);
    return {};
  }
}
