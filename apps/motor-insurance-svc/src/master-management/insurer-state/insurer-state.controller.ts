import { Controller } from '@nestjs/common';
import { InsurerStateService } from './insurer-state.service';
import { GrpcMethod } from '@nestjs/microservices';
import { CreateInsurerStateDto, UpdateInsurerStateDto } from './dto/insurer-state.dto';

@Controller('insurer-state')
export class InsurerStateController {
  constructor(private readonly insurerStateService: InsurerStateService) {}

  @GrpcMethod('MotorInsuranceService', 'CreateInsurerState')
   async createInsurerState(data: CreateInsurerStateDto) {
     const created = await this.insurerStateService.createState(data);
     return { state: created };
   }
     
   @GrpcMethod('MotorInsuranceService', 'GetInsurerState')
   async getState({ id }: { id: string }) {
     const state = await this.insurerStateService.getState(id);
     return {state};
   }
    
   @GrpcMethod('MotorInsuranceService', 'ListInsurerState')
   async listState(data: { page: number; limit: number }) {
     const page = data.page || 1;
     const limit = data.limit || 10;
 
     const { items, totalItems } = await this.insurerStateService.listStates(page, limit);
 
     const totalPages = Math.ceil(totalItems / limit);
 
     return {
       items,
       totalItems,
       totalPages,
       currentPage: page,
     };
   }
     
   @GrpcMethod('MotorInsuranceService', 'UpdateInsurerState')
   async updateState(data: { id: string } & UpdateInsurerStateDto) {
     const { id, ...dto } = data;
     return this.insurerStateService.updateState(id, dto);
   }
     
   @GrpcMethod('MotorInsuranceService', 'DeleteInsurerState')
   deleteState(data: { id: string }) {
     this.insurerStateService.deleteState(data.id); 
     return {};
   }
}
