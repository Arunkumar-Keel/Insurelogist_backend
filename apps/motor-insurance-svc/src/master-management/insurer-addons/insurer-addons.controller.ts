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
 
 
 
 
   @GrpcMethod('MotorInsuranceService', 'UpdateinsurerAddons')
   async updateInsurerAddons(data: { id: string } & UpdateAddonsDto) {
     const { id, ...dto } = data;
     return this.insurerAddonsService.updateInsurerAddons(id, dto);
   }
  
 
   
}
