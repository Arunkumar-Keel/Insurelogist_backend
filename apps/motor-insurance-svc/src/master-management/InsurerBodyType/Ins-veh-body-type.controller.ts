import { Controller } from '@nestjs/common';
import { GrpcMethod } from '@nestjs/microservices';
import { InsurerVehicleBodyTypeService } from './Ins-veh-body-type.service';
import { CreateInsurerVehBodyTypeDto, UpdateInsurerVehBodyTypeDto } from '../model/dtos/insurer-veh-body-type.dto';

@Controller()
export class InsVehBodytypeController {
  constructor(private readonly bodyTypeService: InsurerVehicleBodyTypeService) {}

  @GrpcMethod('MotorInsuranceService', 'CreateInsVehBodyType')
  async createBodyType(data: CreateInsurerVehBodyTypeDto) {
    const created = await this.bodyTypeService.createVehicleBodyType(data);
    return { bodyType: created };
  }

  @GrpcMethod('MotorInsuranceService', 'GetInsVehBodyType')
  async getBodyType(data: { id: string }) {
    return this.bodyTypeService.getVehicleBodyType(data.id);
  }

  @GrpcMethod('MotorInsuranceService', 'UpdateInsVehBodyType')
  async updateBodyType(data: { id: string } & UpdateInsurerVehBodyTypeDto) {
    return this.bodyTypeService.updateVehicleBodyType(data);
  }

  @GrpcMethod('MotorInsuranceService', 'ListInsVehBodyTypes')
  async listBodyType(data: { page: number; limit: number; filters?: Record<string, string>;  }) {
    const page = data.page || 1;
    const limit = data.limit || 10;

     const filterMap = data.filters || {};
      const servicePayload = {
      page,
      limit,
      searchTerm: filterMap.searchTerm,
      sortBy: filterMap.sortBy,
      sortOrder: (filterMap.sortOrder as 'asc' | 'desc') || 'desc',
      active: filterMap.active !== undefined ? filterMap.active === 'true' : undefined,
      deleted: filterMap.deleted ? filterMap.deleted === 'true' : false,
      dropdown: filterMap.dropdown ? filterMap.dropdown === 'true' : false,
      createdBy: filterMap.createdBy,
      updatedBy: filterMap.updatedBy,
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
