import { Controller} from '@nestjs/common';
import { RtoService } from './rto.service';
import { GrpcMethod } from '@nestjs/microservices';
import { CreateRTODto, UpdateRTODto } from './dto/rto.dto';

@Controller('rto')
export class RtoController {
  constructor(private readonly rtoService: RtoService) {}

 
   @GrpcMethod('MasterManagementService', 'CreateRTO')
   async createRTO(data: CreateRTODto) {
     return this.rtoService.createRTO(data);
   }
 
   @GrpcMethod('MasterManagementService', 'GetRTO')
   async getRTO({ id }: { id: string }) {
     const rto = await this.rtoService.getRTO(id);
     return rto;
   }
   @GrpcMethod('MasterManagementService', 'ListRTOAll')
   async listRTOAll(_: {}) {
     return this.rtoService.listRTOAll();
   }
   @GrpcMethod('MasterManagementService', 'ListRTO')
   async listRTO(dto: {
     page?: number;
     limit?: number;
     displayName?: string;
     cityId?: string;
     districtId?: string;
     stateId?: string;
     rtoRegionId?: string;
     iplRtoRegionId?: string;
     rtoZoneId?: string;
     iplRtoZoneId?: string;
     active?: boolean;
     createdBy?: string;
     updatedBy?: string;
     deleted?: boolean;
 
   }) {
     return this.rtoService.listRTO(dto.page || 1, dto.limit || 10, {
       displayName: dto.displayName,
       cityId: dto.cityId,
       districtId: dto.districtId,
       stateId: dto.stateId,
       active: dto.active,
       createdBy: dto.createdBy,
       updatedBy: dto.updatedBy,
       deleted: dto.deleted,
     });
   }
 
   @GrpcMethod('MasterManagementService', 'UpdateRTO')
   async updateRTO(data: { id: string } & UpdateRTODto) {
     const { id, ...dto } = data;
     return this.rtoService.updateRTO(id, dto);
   }
 
   @GrpcMethod('MasterManagementService', 'DeleteRTO')
   deleteRTO(data: { id: string }) {
     this.rtoService.deleteRTO(data.id); return {};
   }
 
   @GrpcMethod('MasterManagementService', 'RTOSearch')
   async RTOSearch(dto: {
     page?: number;
     limit?: number;
     search?: string;
   }) {
     return this.rtoService.RTOSearch({
       page: dto.page || 1,
       limit: dto.limit || 10,
       search: dto.search,
     });
   }
 
}
