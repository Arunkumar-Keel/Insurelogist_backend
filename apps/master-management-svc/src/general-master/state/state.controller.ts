import { Controller } from '@nestjs/common';
import { StateService } from './state.service';
import { GrpcMethod } from '@nestjs/microservices';
import { CreateGeneralStateDto, UpdateGeneralStateDto } from './dto/state.dto';

@Controller('state')
export class StateController {
  constructor(private readonly stateService: StateService) {}

  @GrpcMethod('MasterManagementService', 'CreateGeneralState')
  async createGeneralState(data: CreateGeneralStateDto) {
    const state = await this.stateService.createGeneralState(data);
    return  state ; 
  }

  @GrpcMethod('MasterManagementService', 'GetGeneralState')
  async getState({ id }: { id: string }) {
    const state = await this.stateService.getState(id);
    return  state ; 
  }

   @GrpcMethod('MasterManagementService', 'GetStateIplId')
  async getStateIplId(data: { iplStateId: string }) {
    return this.stateService.getStateIplId(data.iplStateId);
  }

  @GrpcMethod('MasterManagementService', 'ListGeneralState')
async listState(payload: {
  page: number;
  limit: number;
  countryId?: string;
  name?: string;
  code?: string;
  displayName?: string;
  active?: boolean;
  createdBy?: string;
  updatedBy?: string;
  deleted?: boolean;
  sortBy?: string;
  sortOrder?: "asc" | "desc";
  searchTerm?: string;
  dropdown?: boolean;
}) {
  const {
    page,
    limit,
    countryId,
    name,
    code,
    displayName,
    active,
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
      active,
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
  async updateState(data: { id: string } & UpdateGeneralStateDto) {
    const { id, ...dto } = data;
    const state = await this.stateService.updateState(id, dto);
    return { state }; 
  }

 @GrpcMethod('MasterManagementService', 'DeleteGeneralState')
async deleteState(data: { ids: string[] }) {
  await this.stateService.deleteState(data.ids);
   return {};
}



  @GrpcMethod('MasterManagementService', 'StateSearch')
  async StateSearch({
    page,
    limit,
    search,
  }: {
    page: number;
    limit: number;
    search?: string;
  }) {
    const result = await this.stateService.stateSearch({
      page: page || 1,
      limit: limit || 10,
      search,
    });
    return result; 
  }
}