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
    return { state }; 
  }

  @GrpcMethod('MasterManagementService', 'GetGeneralState')
  async getState({ id }: { id: string }) {
    const state = await this.stateService.getState(id);
    return  state ; 
  }

  

  @GrpcMethod('MasterManagementService', 'ListGeneralState')
async listState({
  page,
  limit,
  countryId,
  active,
  createdBy,
  updatedBy,
  deleted,
}: {
  page: number;
  limit: number;
  countryId?: string;
  active?: boolean;
  createdBy?: string;
  updatedBy?: string;
  deleted?: boolean;
}) {
  const result = await this.stateService.listState(page, limit, {
    countryId,
    active,
    createdBy,
    updatedBy,
    deleted,
  });

  const { items = [], total = 0, currentPage = page } = result;
  const totalPages = Math.ceil(total / limit);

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
  async deleteState(data: { id: string }) {
    const result = await this.stateService.deleteState(data.id);
    return result; 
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