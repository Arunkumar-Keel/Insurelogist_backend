import { Controller } from '@nestjs/common';
import { InsurerPincodeService } from './insurer-pincode.service';
import { GrpcMethod } from '@nestjs/microservices';
import { CreateInsurerPincodeDto, UpdateInsurerPincodeDto } from './dto/insurer-pincode.dto';

@Controller('insurer-pincode')
export class InsurerPincodeController {
  constructor(private readonly insurerPincodeService: InsurerPincodeService) {}

   @GrpcMethod('MotorInsuranceService', 'CreateInsurerPincode')
    async createInsurerpincode(data: CreateInsurerPincodeDto) {
      return this.insurerPincodeService.createInsurerPincode(data);
    }
  
   @GrpcMethod('MotorInsuranceService', 'GetInsurerPincode')
  async getPincode({ id }: { id: string }) {
    const pincode = await this.insurerPincodeService.getPincode(id);
    return pincode
  
}
  
   
    @GrpcMethod('MotorInsuranceService', 'ListInsurerPincode')
    async listPincode(data: { page: number; limit: number }) {
     const page = data.page || 1;
     const limit = data.limit || 10;
 
     const { items, totalItems } = await this.insurerPincodeService.listPincode(page, limit);
 
     const totalPages = Math.ceil(totalItems / limit);
 
     return {
       items,
       totalItems,
       totalPages,
       currentPage: page,
     };
   }
  
  
  
    @GrpcMethod('MotorInsuranceService', 'UpdateInsurerPincode')
    async updatePincode(data: { id: string } & UpdateInsurerPincodeDto) {
      const { id, ...dto } = data;
      return this.insurerPincodeService.updatePincode(id, dto);
    }
  
    @GrpcMethod('MotorInsuranceService', 'DeleteInsurerPincode')
    deletePincode(data: { id: string }) {
      this.insurerPincodeService.deletePincode(data.id); return {};
    }
  
  }