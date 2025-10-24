import { Controller } from '@nestjs/common';
import { GrpcMethod } from '@nestjs/microservices';
import { CreatePreviousInsurerMasterDto, UpdatePreviousInsurerMasterDto } from '../model/dtos/prev-insurer-master.dto';
import { InsurerPreviousInsurerService } from './prev-insurer-master.service';


@Controller()
export class InsurerPreviousInsurerController {
  constructor(private readonly previousInsurerService: InsurerPreviousInsurerService) {}

  @GrpcMethod('InsurerService', 'CreateInsurerPreviousInsurer')
  async createPreviousInsurer(data: CreatePreviousInsurerMasterDto) {
    return this.previousInsurerService.createPreviousInsurer(data);
  }

  @GrpcMethod('InsurerService', 'GetInsurerPreviousInsurer')
  async getPreviousInsurer(data: { id: string }) {
    return this.previousInsurerService.getPreviousInsurer(data.id);
  }

  @GrpcMethod('InsurerService', 'UpdateInsurerPreviousInsurer')
  async updatePreviousInsurer(data: { id: string } & UpdatePreviousInsurerMasterDto) {
    return this.previousInsurerService.updatePreviousInsurer(data);
  }

  @GrpcMethod('InsurerService', 'ListInsurerPreviousInsurers')
  async listPreviousInsurers(data: { page: number; limit: number; filters?: any }) {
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
    const { items, totalItems } = await this.previousInsurerService.listPreviousInsurers(servicePayload);
    const totalPages = Math.ceil(totalItems / limit);

    return { items, totalItems, totalPages, currentPage: page };
  }

  @GrpcMethod('InsurerService', 'DeleteInsurerPreviousInsurer')
  async deletePreviousInsurer(data: { ids: string[] }) {
    await this.previousInsurerService.deletePreviousInsurer(data.ids);
    return {};
  }
}
