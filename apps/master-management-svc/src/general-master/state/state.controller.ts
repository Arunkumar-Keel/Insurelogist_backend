import { Controller } from '@nestjs/common';
import { StateService } from './state.service';
import { GrpcMethod } from '@nestjs/microservices';
import { CreateGeneralStateDto, UpdateGeneralStateDto } from './dto/state.dto';

@Controller('state')
export class StateController {
  constructor(private readonly stateService: StateService) {}

   @GrpcMethod('MasterManagementService', 'CreateGeneralState')
   async createGeneralState(data: CreateGeneralStateDto) {
     return this.stateService.createGeneralState(data);
   }
 
   @GrpcMethod('MasterManagementService', 'GetGeneralState')
   async getState({ id }: { id: string }) {
     const state = await this.stateService.getState(id);
     return state;
   }
   @GrpcMethod('MasterManagementService', 'ListStateAll')
   async listStateAll(_: {}) {
     return this.stateService.listStateAll();
   }
   @GrpcMethod('MasterManagementService', 'ListGeneralState')
   async listState(dto: {
     page: number;
     limit: number;
     name?: string;
     code?: string;
     displayName?: string;
     active?: boolean;
     createdBy?: string;
     updatedBy?: string;
     deleted?: boolean;
   }) {
     return this.stateService.listState(dto.page || 1, dto.limit || 10, {
       name: dto.name,
       code: dto.code,
       displayName: dto.displayName,
       active: dto.active,
       createdBy: dto.createdBy,
       updatedBy: dto.updatedBy,
       deleted: dto.deleted,
     });
   }
 
 
   @GrpcMethod('MasterManagementService', 'UpdateGeneralState')
   async updateState(data: { id: string } & UpdateGeneralStateDto) {
     const { id, ...dto } = data;
     return this.stateService.updateState(id, dto);
   }
 
   @GrpcMethod('MasterManagementService', 'DeleteGeneralState')
   deleteState(data: { id: string }) {
     this.stateService.deleteState(data.id); return {};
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
     return this.stateService.stateSearch({
       page: page || 1,
       limit: limit || 10,
       search,
     });
   }
}
