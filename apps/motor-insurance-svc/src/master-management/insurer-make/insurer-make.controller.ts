import { Controller } from '@nestjs/common';
import { InsurerMakeService } from './insurer-make.service';
import { GrpcMethod } from '@nestjs/microservices';
import { CreateInsurerMakeDto, UpdateInsurerMakeDto } from '../model/dtos/insurer-make.dto';

@Controller('insurer-make')
export class InsurerMakeController {
  constructor(private readonly insurerMakeService: InsurerMakeService) {}

  @GrpcMethod('MotorInsuranceService', 'CreateInsurerMake')
  async createInsurerMake(data: CreateInsurerMakeDto& { meta?: any }) {
    const created = await this.insurerMakeService.createMake(data);
    return { make: created };
  }

  @GrpcMethod('MotorInsuranceService', 'GetInsurerMake')
  async getInsurerMake(payload: { id: string ,meta?: any}) {
    const { id, meta } = payload;
    const insurerMake = await this.insurerMakeService.getMake(id,meta);
    return { make :insurerMake };
  }

  @GrpcMethod('MotorInsuranceService', 'GetInsurerMakeByInsurerAndMakeId')
  async getByInsurerAndMakeId(payload: { gInsurerId: string ,makeId: string}) {
    const { gInsurerId, makeId } = payload;
    console.log
    const insurerMake = await this.insurerMakeService.getByInsurerAndMakeId(gInsurerId,makeId);
    return insurerMake ;
  }

  @GrpcMethod('MotorInsuranceService', 'ListInsurerMakes')
  async listInsurerMakes(data: { page: number; limit: number ; filters?: Record<string, string>;  }) {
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
    const { items, totalItems } = await this.insurerMakeService.listMakes(servicePayload);
    const totalPages = Math.ceil(totalItems / limit);

    return {
      items,
      totalItems,
      totalPages,
      currentPage: page,
    };
  }

  @GrpcMethod('MotorInsuranceService', 'UpdateInsurerMake')
  async updateInsurerMake(data: { id: string,meta?:any } & UpdateInsurerMakeDto) {
    const { id,meta, ...dto } = data;
    const update = await this.insurerMakeService.updateMake(id, dto,meta);
    return {make : update }
  }

  @GrpcMethod('MotorInsuranceService', 'DeleteInsurerMake')
  async deleteInsurerMake(data: { ids: string[],meta?:any }) {
    await this.insurerMakeService.deleteMake(data.ids,data.meta);
    return {};
  }
}
