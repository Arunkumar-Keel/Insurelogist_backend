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

  @GrpcMethod('MasterManagementService', 'ListStateAll')
  async listStateAll(_: {}) {
    const result = await this.stateService.listStateAll();
    return result; 
  }

  @GrpcMethod('MasterManagementService', 'ListGeneralState')
  async listState(data: { page: number; limit: number }) {
    const page = data.page || 1;
    const limit = data.limit || 10;

    const { items, totalItems } = await this.stateService.listState(page, limit);

    const totalPages = Math.ceil(totalItems / limit);

    return {
      items,
      totalItems,
      totalPages,
      currentPage: page,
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