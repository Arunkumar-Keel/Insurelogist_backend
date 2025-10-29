import { Controller } from '@nestjs/common';
import { GrpcMethod } from '@nestjs/microservices';
import { InsurerAddonsService } from './insurer-addons.service';
import { CreateAddonsDto, UpdateAddonsDto } from './dto/insurer-addon.dto';

@Controller('insurer-addons')
export class InsurerAddonsController {
  constructor(private readonly insurerAddonsService: InsurerAddonsService) { }

  @GrpcMethod('MotorInsuranceService', 'CreateInsurerAddon')
  async CreateInsurerAddon(data: CreateAddonsDto) {
    const create =  await this.insurerAddonsService.CreateInsurerAddon(data);
    return {addon : create}
  }

  @GrpcMethod('MotorInsuranceService', 'GetInsurerAddon')
  async getInsurerAddons({ id }: { id: string }) {
  const getById = await this.insurerAddonsService.getInsurerAddon(id);
  return {addon : getById}
  }

  @GrpcMethod('MotorInsuranceService', 'UpdateInsurerAddon')
  async updateInsurerAddons(data: { id: string } & UpdateAddonsDto) {
    const { id, ...dto } = data;
    const update = await this.insurerAddonsService.updateInsurerAddon(id, dto);
    return {addon : update}
  }

  @GrpcMethod('MotorInsuranceService', 'ListInsurerAddons')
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
      gInsurerId: filterMap.gInsurerId,
      gAddonId: filterMap.gAddonId,
      createdBy: filterMap.createdBy,
      updatedBy: filterMap.updatedBy,
    };
    const { items, totalItems } = await this.insurerAddonsService.listInsurerAddons(servicePayload);
    const totalPages = Math.ceil(totalItems / limit);

    return {
      items,
      totalItems,
      totalPages,
      currentPage: page,
    };
  }

  @GrpcMethod('MotorInsuranceService', 'DeleteInsurerAddon')
  async deleteInsurerAddons(data: { ids: string[] }) {
    await this.insurerAddonsService.deleteInsurerAddons(data.ids);
    return {};
  }
}
