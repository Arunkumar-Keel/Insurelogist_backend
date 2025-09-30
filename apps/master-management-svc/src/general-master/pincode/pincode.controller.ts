import { Controller } from '@nestjs/common';
import { PincodeService } from './pincode.service';
import { CreateGeneralPincodeDto, UpdateGeneralPincodeDto } from '../../motor-master/dtos/motor-general-pincode';
import { GrpcMethod } from '@nestjs/microservices';

@Controller('pincode')
export class PincodeController {
  constructor(private readonly pincodeService: PincodeService) {}

  @GrpcMethod('MasterManagementService', 'CreateGeneralPincode')
   async createGeneralpincode(data: CreateGeneralPincodeDto) {
     return this.pincodeService.createGeneralPincode(data);
   }
 
  @GrpcMethod('MasterManagementService', 'GetGeneralPincode')
 async getPincode({ id }: { id: string }) {
   const pincode = await this.pincodeService.getPincode(id);
 
   if (!pincode) {
     return { items: [], total: 0 };
   }
 
   return {
     items: [pincode], 
     total: 1,
   };
 }
 
   @GrpcMethod('MasterManagementService', 'ListPincodeAll')
   async listPincodeAll(_: {}) {
     return this.pincodeService.listPincodeAll();
   }
   @GrpcMethod('MasterManagementService', 'ListGeneralPincode')
   async listPincode(dto: {
     page: number;
     limit: number;
     cityId?: string;
     districtId?: string;
     stateId?: string;
     countryId?: string;
     code?: string;
     active?: boolean;
     createdBy?: string;
     updatedBy?: string;
     deleted?: boolean;
   }) {
     return this.pincodeService.listPincode(dto.page || 1, dto.limit || 10, {
       cityId: dto.cityId,
       districtId: dto.districtId,
       stateId: dto.stateId,
       countryId: dto.countryId,
       code: dto.code,
       active: dto.active,
       createdBy: dto.createdBy,
       updatedBy: dto.updatedBy,
       deleted: dto.deleted,
     });
   }
 
 
 
   @GrpcMethod('MasterManagementService', 'UpdateGeneralPincode')
   async updatePincode(data: { id: string } & UpdateGeneralPincodeDto) {
     const { id, ...dto } = data;
     return this.pincodeService.updatePincode(id, dto);
   }
 
   @GrpcMethod('MasterManagementService', 'DeleteGeneralPincode')
   deletePincode(data: { id: string }) {
     this.pincodeService.deletePincode(data.id); return {};
   }
 
   @GrpcMethod('MasterManagementService', 'PincodeSearch')
   async PincodeSearch({
     page,
     limit,
     search,
   }: {
     page: number;
     limit: number;
     search?: string;
   }) {
     return this.pincodeService.pincodeSearch({
       page: page || 1,
       limit: limit || 10,
       search,
     });
   }
 
 
}
