import { Controller } from '@nestjs/common';
import { GeneralFinancerListMasterService } from './general-financer-list-master.service';
import { CreateGeneralFinancerListDto, UpdateGeneralFinancerListDto } from './dto/general-financer-list-master.dto';
import { GrpcMethod } from '@nestjs/microservices';

@Controller('general-financer-list-master')
export class GeneralFinancerListMasterController {
  constructor(private readonly generalFinancerListMasterService: GeneralFinancerListMasterService) {}

  @GrpcMethod('MasterManagementService', 'CreateGeneralFinancerListMaster')
   async createGeneralFinancerListMaster(data: CreateGeneralFinancerListDto) {
     return this.generalFinancerListMasterService.createGeneralFinancerListMaster(data);
   }
 
   @GrpcMethod('MasterManagementService', 'ListGeneralFinancerListMasterAll')
   async listGeneralFinancerListMasterAll(_: {}) {
     return this.generalFinancerListMasterService.listGeneralFinancerListMasterAll();
   }
 
  @GrpcMethod('MasterManagementService', 'GetGeneralFinancerListMaster')
 async getGeneralFinancerListMaster({ id }: { id: string }) {
   const financer = await this.generalFinancerListMasterService.getGeneralFinancerListMaster(id);
   return { financer };
 }
 
   @GrpcMethod('MasterManagementService', 'ListGeneralFinancerListMaster')
   async listGeneralFinancerListMaster({
     page,
     limit,
     active,
     createdBy,
     updatedBy,
     deleted,
   }: {
     page: number;
     limit: number;
     active?: boolean;
     createdBy?: string;
     updatedBy?: string;
     deleted?: boolean;
   }) {
     return this.generalFinancerListMasterService.listGeneralFinancerListMaster(page || 1, limit || 10, {
     
       active,
       createdBy,
       updatedBy,
       deleted,
     });
   }
 
 
   @GrpcMethod('MasterManagementService', 'UpdateGeneralFinancerListMaster')
   async updateGeneralFinancerListMaster(data: { id: string } & UpdateGeneralFinancerListDto) {
     const { id, ...dto } = data;
     return this.generalFinancerListMasterService.updateGeneralFinancerListMaster(id, dto);
   }
   @GrpcMethod('MasterManagementService', 'DeleteGeneralFinancerListMaster')
   deleteGeneralFinancerListMaster(data: { id: string }) {
     this.generalFinancerListMasterService.deleteGeneralFinancerListMaster(data.id); return {};
   }
 
   @GrpcMethod('MasterManagementService', 'SearchGeneralFinancerListMaster')
   async GeneralFinancerListMasterSearch({
     page,
     limit,
     search,
   }: {
     page: number;
     limit: number;
     search?: string;
   }) {
     return this.generalFinancerListMasterService.GeneralFinancerListMasterSearch({
       page: page || 1,
       limit: limit || 10,
       search,
     });
   }
}
