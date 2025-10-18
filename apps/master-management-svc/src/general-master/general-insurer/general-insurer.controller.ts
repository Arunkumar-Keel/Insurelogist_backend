import { Controller, Get, Post, Body, Patch, Param, Delete } from '@nestjs/common';
import { GeneralInsurerService } from './general-insurer.service';
import { GrpcMethod } from '@nestjs/microservices';
import { CreateInsurerDto, UpdateInsurerDto } from '../../motor-master/dtos/insurer-master.dto';

@Controller('general-insurer')
export class GeneralInsurerController {
  constructor(private readonly generalInsurerService: GeneralInsurerService) {}

  @GrpcMethod('MasterManagementService', 'CreateInsurer')
  async createInsurerMaster(data: CreateInsurerDto) {
    const result = await this.generalInsurerService.createInsurerMaster(data);
    return result;
  }

  @GrpcMethod('MasterManagementService', 'GetInsurer')

  async getInsurerMaster(data: { id: string }) {

    return this.generalInsurerService.getInsurerMaster(data.id);
  }
  
  @GrpcMethod('MasterManagementService', 'UpdateInsurer')
  async updateInsurerMaster(data: { id: string } & UpdateInsurerDto) {
    return this.generalInsurerService.updateInsurerMaster(data);
  }

  @GrpcMethod('MasterManagementService', 'ListInsurers')
  async listInsurerMaster(data: { page: number; limit: number; filters?: Record<string, string>; }) {
    const page = data.page ;
    const limit = data.limit ;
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
    };
    const { items, totalItems } = await this.generalInsurerService.listInsurerMaster(servicePayload);

    const totalPages = Math.ceil(totalItems / limit);

    return {
      items,
      totalItems,
      totalPages,
      currentPage: page,
    };
  }
  @GrpcMethod('MasterManagementService', 'DeleteInsurer')
  async deleteInsurerMaster(data: { ids: string[] }) {
    await this.generalInsurerService.deleteInsurerMaster(data.ids);
    return {};
  }
}
