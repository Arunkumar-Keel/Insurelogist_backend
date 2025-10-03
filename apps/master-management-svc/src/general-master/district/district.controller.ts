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
    async listDistrict(data: { page: number; limit: number }) {
    const page = data.page || 1;
    const limit = data.limit || 10;

    const { items, totalItems } = await this.districtService.listDistrict(page, limit);

    const totalPages = Math.ceil(totalItems / limit);

    return {
      items,
      totalItems,
      totalPages,
      currentPage: page,
    };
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
