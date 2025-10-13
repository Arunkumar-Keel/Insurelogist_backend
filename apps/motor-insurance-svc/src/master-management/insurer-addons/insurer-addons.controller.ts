import { Controller } from '@nestjs/common';
import { InsurerAddonsService } from './insurer-addons.service';
import { GrpcMethod } from '@nestjs/microservices';
import { CreateAddonsDto, UpdateAddonsDto } from './dto/insurer-addon.dto';

@Controller('insurer-addons')
export class InsurerAddonsController {
  constructor(private readonly insurerAddonsService: InsurerAddonsService) {}

 @GrpcMethod('MotorInsuranceService', 'CreateInsurerAddon')
   async CreateInsurerAddon(data: CreateAddonsDto) {
     return this.insurerAddonsService.CreateInsurerAddon(data);
   }
 
  
 
 @GrpcMethod('MotorInsuranceService', 'GetInsurerAddons')
 async getInsurerAddons({ id }: { id: string }) {
   const addon = await this.insurerAddonsService.getInsurerAddons(id);
   return { addon }; 
 }
 
 
 
 
   @GrpcMethod('MotorInsuranceService', 'UpdateInsurerAddon')
   async updateInsurerAddons(data: { id: string } & UpdateAddonsDto) {
     const { id, ...dto } = data;
     return this.insurerAddonsService.updateInsurerAddons(id, dto);
   }
   @GrpcMethod('MotorInsuranceService', 'ListInsurerAddons')
  async listInsurerAddons(data: {
    page?: number;
    limit?: number;
    searchTerm?: string;
    sortBy?: string;
    sortOrder?: 'asc' | 'desc';
    active?: boolean;
    deleted?: boolean;
    iplInsurerId?: string;
    iplAddonId?: string;
    dropdown?: boolean;
  }) {
    return this.insurerAddonsService.listInsurerAddons(data);
  }

  @GrpcMethod('MotorInsuranceService', 'DeleteInsurerAddons')
 async deleteInsurerAddons(data: {ids: string[] }) {
   await  this.insurerAddonsService.deleteInsurerAddons(data.ids); return {};
  }

   
}
