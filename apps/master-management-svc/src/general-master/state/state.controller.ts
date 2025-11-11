import { Controller } from '@nestjs/common';
import { StateService } from './state.service';
import { GrpcMethod } from '@nestjs/microservices';
import { CreateGeneralStateDto, ListGeneralStateDto, UpdateGeneralStateDto } from './dto/state.dto';

@Controller('state')
export class StateController {
  constructor(private readonly stateService: StateService) { }

  @GrpcMethod('MasterManagementService', 'CreateGeneralState')
  async createGeneralState(data: CreateGeneralStateDto & { meta?: any }) {
    const { meta, ...dto } = data;
    const state = await this.stateService.createGeneralState(dto, meta);
    return state;
  }

  @GrpcMethod('MasterManagementService', 'GetGeneralState')
  async getState({ id }: { id: string; meta?: any }) {
    const state = await this.stateService.getState(id);
    return state;
  }



  @GrpcMethod('MasterManagementService', 'ListGeneralState')
  async listState(payload: ListGeneralStateDto) {
    const {
      page,
      limit,
      countryId,
      name,
      code,
      displayName,
      isActive,
      createdBy,
      updatedBy,
      deleted,
      sortBy,
      sortOrder,
      searchTerm,
      dropdown,
    } = payload;

    const result = await this.stateService.listState(
      page,
      limit,
      {
        countryId,
        name,
        code,
        displayName,
        isActive,
        createdBy,
        updatedBy,
        deleted,
      },
      sortBy,
      sortOrder,
      searchTerm,
      dropdown
    );
    const { items = [], total = 0, currentPage = page, totalPages = Math.ceil(total / limit) } = result;

    return {
      items,
      total,
      currentPage,
      totalPages,
    };
  }




  @GrpcMethod('MasterManagementService', 'UpdateGeneralState')
  async updateState(data: { id: string, meta?: any } & UpdateGeneralStateDto) {
    const { id, meta, ...dto } = data;
    const state = await this.stateService.updateState(id, dto, meta);
    return state;
  }

  @GrpcMethod('MasterManagementService', 'DeleteGeneralState')
  async deleteState(data: { ids: string[], meta?: any }) {
    await this.stateService.deleteState(data.ids, data.meta);
    return {};
  }



  //   @GrpcMethod('MasterManagementService', 'StateSearch')
  //   async StateSearch({
  //     page,
  //     limit,
  //     search,
  //   }: {
  //     page: number;
  //     limit: number;
  //     search?: string;
  //   }) {
  //     const result = await this.stateService.stateSearch({
  //       page: page || 1,
  //       limit: limit || 10,
  //       search,
  //     });
  //     return result; 
  //   }
}