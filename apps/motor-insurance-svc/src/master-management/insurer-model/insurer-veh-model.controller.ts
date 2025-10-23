import { Controller } from '@nestjs/common';
import { GrpcMethod } from '@nestjs/microservices';
import { InsurerModelService } from './insurer-veh-model.service';
import { CreateInsurerModelDto, UpdateInsurerModelDto } from '../model/dtos/insurer-veh-model.dto';

@Controller('insurer-vehicle-model')
export class InsurerVehicleModelController {
  constructor(private readonly insurerModelService: InsurerModelService) {}

  @GrpcMethod('MotorInsuranceService', 'CreateInsVehModel')
  async createInsurerModel(data: CreateInsurerModelDto ) {
    return await this.insurerModelService.createModel(data);
  }

  @GrpcMethod('MotorInsuranceService', 'GetInsVehModel')
  async getInsurerModel({ id }: { id: string }) {
    return await this.insurerModelService.getModel(id);
  }

  @GrpcMethod('MotorInsuranceService', 'ListInsModel')
  async listInsurerModels(data: { page: number; limit: number; filters?: Record<string, string>; }) {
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
    
    const { items, totalItems } = await this.insurerModelService.listModel(servicePayload);
    const totalPages = Math.ceil(totalItems / limit);

    return {
      items,
      totalItems,
      totalPages,
      currentPage: page,
    };
  }

  @GrpcMethod('MotorInsuranceService', 'UpdateInsVehModel')
  async updateInsurerModel(data: { id: string } & UpdateInsurerModelDto ) {
    const { id, ...dto } = data;
    return this.insurerModelService.updateModel(id, dto);
  }

  @GrpcMethod('MotorInsuranceService', 'DeleteInsVehModel')
  async deleteInsurerModel(data: { ids: string[] }) {
    const result = await this.insurerModelService.deleteModel(data.ids);
    return result;
  }
}