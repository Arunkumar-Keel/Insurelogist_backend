import { Controller } from '@nestjs/common';
import { GrpcMethod } from '@nestjs/microservices';
import { CreateInsurerVehBodyTypeDto, UpdateInsurerVehBodyTypeDto } from '../model/dtos/insurer-veh-body-type.dto';
import { InsurerVehicleBodyStyleService } from './ins-veh-body-style.service';
import { CreateInsurerVehBodyStyleDto, UpdateInsurerVehBodyStyleDto } from '../model/dtos/insurer-bank-style.dto';

@Controller()
export class InsVehBodyStyleController {
  constructor(private readonly bodyStyleService: InsurerVehicleBodyStyleService) {}

  @GrpcMethod('MotorInsuranceService', 'CreateInsVehBodyStyle')
  async createBodyType(data: CreateInsurerVehBodyStyleDto & { meta?: any }) {
    const created =  await this.bodyStyleService.createVehicleBodyStyle(data);
     return  {bodyStyle : created}
  }

  @GrpcMethod('MotorInsuranceService', 'GetInsVehBodyStyle')
  async getBodyType(data: { id: string ;meta?: any}) {
    const findById = await this.bodyStyleService.getVehicleBodyStyle(data.id,data.meta);
    return {bodyStyle : findById}
  }

  @GrpcMethod('MotorInsuranceService', 'UpdateInsVehBodyStyle')
  async updateBodyType(data: { id: string;meta?: any } & UpdateInsurerVehBodyStyleDto) {
     const { id, meta, ...dto } = data; 

    const update = await this.bodyStyleService.updateVehicleBodyStyle({ ...dto, id }, meta);
    return {bodyStyle : update}
  }

  @GrpcMethod('MotorInsuranceService', 'ListInsVehBodyStyles')
  async listBodyType(data: { 
      page: number;
    limit: number;
    filters?: Record<string, string>;
   }) {
    const page = data.page || 1;
    const limit = data.limit || 10;
    const filterMap = data.filters || {};

    const servicePayload = {
      page,
      limit,
      searchTerm: filterMap.searchTerm,
      sortBy: filterMap.sortBy,
      sortOrder: (filterMap.sortOrder as 'asc' | 'desc') || 'desc',
      isActive: filterMap.isActive !== undefined ? filterMap.isActive === 'true' : undefined,
      isDeleted: filterMap.isDeleted ? filterMap.isDeleted === 'true' : false,
      dropdown: filterMap.dropdown ? filterMap.dropdown === 'true' : false,
      createdBy: filterMap.createdBy,
      updatedBy: filterMap.updatedBy,
      gInsurerId : filterMap.gInsurerId,
      mBodyStyleId : filterMap.mBodyStyleId,
      iBodyTypeId : filterMap.iBodyTypeId
    };

    const { items, totalItems } = await this.bodyStyleService.listVehicleBodyStyle(servicePayload);
    const totalPages = Math.ceil(totalItems / limit);

    return { items, totalItems, totalPages, currentPage: page };
  }

  @GrpcMethod('MotorInsuranceService', 'DeleteInsVehBodyStyle')
  async deleteBodyType(data: { ids: string[],meta?: any }) {
    await this.bodyStyleService.deleteVehicleBodyStyle(data.ids,data.meta);
    return {};
  }
}
