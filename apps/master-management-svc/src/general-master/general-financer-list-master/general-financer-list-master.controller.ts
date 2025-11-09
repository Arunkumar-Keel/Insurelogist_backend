import { Controller } from '@nestjs/common';
import { GeneralFinancerListMasterService } from './general-financer-list-master.service';
import { CreateGeneralFinancerListDto, UpdateGeneralFinancerListDto, ListGeneralFinancerListMasterDto } from './dto/general-financer-list-master.dto';
import { GrpcMethod } from '@nestjs/microservices';

@Controller('general-financer-list-master')
export class GeneralFinancerListMasterController {
  constructor(private readonly generalFinancerListMasterService: GeneralFinancerListMasterService) { }

  @GrpcMethod('MasterManagementService', 'CreateGeneralFinancerListMaster')
  async createGeneralFinancerListMaster(data: CreateGeneralFinancerListDto & { meta?: any }) {
    const financer = await this.generalFinancerListMasterService.createGeneralFinancerListMaster(data);
    return { financer }
  }


  @GrpcMethod('MasterManagementService', 'GetGeneralFinancerListMaster')
  async getGeneralFinancerListMaster(payload: { id: string;meta?: any }) {
    const { id, meta } = payload;
    const financer = await this.generalFinancerListMasterService.getGeneralFinancerListMaster(id,meta);
    return { financer };
  }

  @GrpcMethod('MasterManagementService', 'ListGeneralFinancerListMaster')
  async listGeneralFinancerListMaster(payload: ListGeneralFinancerListMasterDto): Promise<{
    items: any[];
    total: number;
    currentPage: number;
    totalPages: number;
  }> {
    const {
      page = 1,
      limit = 10,
      isActive,
      isDeleted,
      name,
      createdBy,
      updatedBy,
      sortBy = 'createdAt',
      sortOrder = 'desc',
      searchTerm,
      dropdown = false
    } = payload;

    const filters = {
      isActive,
      isDeleted,
      name,
      createdBy,
      updatedBy,
    };

    const result = await this.generalFinancerListMasterService.listGeneralFinancerListMaster(
      page,
      limit,
      filters,
      sortBy,
      sortOrder,
      searchTerm,
      dropdown
    );

    return {
      items: result.items,
      total: result.totalItems,
      currentPage: result.currentPage,
      totalPages: result.totalPages,
    };
  }



  @GrpcMethod('MasterManagementService', 'UpdateGeneralFinancerListMaster')
  async updateGeneralFinancerListMaster(data: { id: string,meta?: any } & UpdateGeneralFinancerListDto) {
    const { id,meta, ...dto } = data;
    const financer = await this.generalFinancerListMasterService.updateGeneralFinancerListMaster(id, dto,meta);
    return { financer }
  }
  @GrpcMethod('MasterManagementService', 'DeleteGeneralFinancerListMaster')
  async deleteGeneralFinancerListMaster(data: { ids: string[],meta?: any }) {
    await this.generalFinancerListMasterService.deleteGeneralFinancerListMaster(data.ids,data.meta); return {};
  }

  //    @GrpcMethod('MasterManagementService', 'SearchGeneralFinancerListMaster')
  //    async GeneralFinancerListMasterSearch({
  //      page,
  //      limit,
  //      search,
  //    }: {
  //      page: number;
  //      limit: number;
  //      search?: string;
  //    }) {
  //      return this.generalFinancerListMasterService.GeneralFinancerListMasterSearch({
  //        page: page || 1,
  //        limit: limit || 10,
  //        search,
  //      });
  //    }
}
