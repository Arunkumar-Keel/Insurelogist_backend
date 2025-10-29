import { Controller } from '@nestjs/common';
import { GrpcMethod } from '@nestjs/microservices';
import { InsurerAddonsService } from './insurer-addons.service';
import { CreateAddonsDto, UpdateAddonsDto } from './dto/insurer-addon.dto';

@Controller('insurer-addons')
export class InsurerAddonsController {
  constructor(private readonly insurerAddonsService: InsurerAddonsService) { }

  @GrpcMethod('MotorInsuranceService', 'CreateInsurerAddon')
  async CreateInsurerAddon(data: CreateAddonsDto) {
    const addon =  await this.insurerAddonsService.CreateInsurerAddon(data);
    return {addon}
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
async listInsurerAddons(data: {
  page?: number;
  limit?: number;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
  searchTerm?: string;
  dropdown?: boolean;
  active?: boolean;
  deleted?: boolean;
  gInsurerId?: string;
  gAddonId?: string;
  gProductId?:string;
  gPolicyTypeId?:string;
}) {
  
  const filters: Record<string, any> = {};

  if (data.active !== undefined) filters.isActive = data.active;
  if (data.deleted !== undefined) filters.isDeleted = data.deleted;
  if (data.gInsurerId) filters.gInsurerId = data.gInsurerId;
  if (data.gAddonId) filters.gAddonId = data.gAddonId;
  if (data.gProductId) filters.gProductId = data.gProductId;
  if (data.gPolicyTypeId) filters.gPolicyTypeId = data.gPolicyTypeId;
  return this.insurerAddonsService.listInsurerAddons({
    page: data.page,
    limit: data.limit,
    sortBy: data.sortBy,
    sortOrder: data.sortOrder,
    searchTerm: data.searchTerm,
    dropdown: data.dropdown,
    filters,
  });
}



  @GrpcMethod('MotorInsuranceService', 'DeleteInsurerAddon')
  async deleteInsurerAddons(data: { ids: string[] }) {
    await this.insurerAddonsService.deleteInsurerAddons(data.ids);
    return {};
  }
}
