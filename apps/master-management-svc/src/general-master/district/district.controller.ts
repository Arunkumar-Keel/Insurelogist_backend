import { Controller} from '@nestjs/common';
import { DistrictService } from './district.service';
import { CreateGeneralDistrictDto, UpdateGeneralDistrictDto } from '../../motor-master/dtos/motor-general-district';
import { GrpcMethod } from '@nestjs/microservices';

@Controller('district')
export class DistrictController {
  constructor(private readonly districtService: DistrictService) {}

   @GrpcMethod('MasterManagementService', 'CreateGeneralDistrict')
    async createGeneraldistrict(data: CreateGeneralDistrictDto) {
      return this.districtService.createGeneralDistrict(data);
    }
  
    @GrpcMethod('MasterManagementService', 'GetGeneralDistrict')
    async getDistrict({ id }: { id: string }) {
      const state = await this.districtService.getDistrict(id);
      return state;
    }
    @GrpcMethod('MasterManagementService', 'ListDistrictAll')
    async listDistrictAll(_: {}) {
      return this.districtService.listDistrictAll();
    }
    @GrpcMethod('MasterManagementService', 'ListGeneralDistrict')
    async listDistrict(dto: {
      page: number;
      limit: number;
      name?: string;
      displayName?: string;
      active?: boolean;
      createdBy?: string;
      updatedBy?: string;
      deleted?: boolean;
    }) {
      return this.districtService.listDistrict(dto.page || 1, dto.limit || 10, {
        name: dto.name,
        displayName: dto.displayName,
        active: dto.active,
        createdBy: dto.createdBy,
        updatedBy: dto.updatedBy,
        deleted: dto.deleted,
      });
    }
  
  
    @GrpcMethod('MasterManagementService', 'UpdateGeneralDistrict')
    async updateDistrict(data: { id: string } & UpdateGeneralDistrictDto) {
      const { id, ...dto } = data;
      return this.districtService.updateDistrict(id, dto);
    }
  
    @GrpcMethod('MasterManagementService', 'DeleteGeneralDistrict')
    deleteDistrict(data: { id: string }) {
      this.districtService.deleteDistrict(data.id); return {};
    }
  
    @GrpcMethod('MasterManagementService', 'DistrictSearch')
    async DistrictSearch({
      page,
      limit,
      search,
    }: {
      page: number;
      limit: number;
      search?: string;
    }) {
      return this.districtService.districtSearch({
        page: page || 1,
        limit: limit || 10,
        search,
      });
    }
  
}
