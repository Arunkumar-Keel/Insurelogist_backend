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
    
     @GrpcMethod('MasterManagementService', 'GetDistrictIplId')
  async getDistrictIplId(data: { iplDistrictId: string }) {
    return this.districtService.getDistrictIplId(data.iplDistrictId);
  }
@GrpcMethod('MasterManagementService', 'ListGeneralDistrict')
async listDistrict(data: {
  page?: number;
  limit?: number;
  countryId?: string;
  stateId?: string;
  active?: boolean;
  createdBy?: string;
  updatedBy?: string;
  deleted?: boolean;
  sortBy?: string;
  sortOrder?: "asc" | "desc";
  searchTerm?: string;
  dropdown?: boolean | string; // string possible from gRPC
}) {
  const {
    page = 1,
    limit = 10,
    countryId,
    stateId,
    active,
    createdBy,
    updatedBy,
    deleted,
    sortBy,
    sortOrder,
    searchTerm,
    dropdown,
  } = data;

  const dropdownFlag = dropdown === true || dropdown === 'true';

  try {
    const result = await this.districtService.listDistrict(
      page,
      limit,
      {
        countryId,
        stateId,
        active,
        createdBy,
        updatedBy,
        deleted,
      },
      sortBy,
      sortOrder,
      searchTerm,
      dropdownFlag
    );

    return {
      items: result.items || [],
      total: result.total || 0,
      currentPage: result.currentPage || page,
      totalPages:
        result.totalPages || Math.ceil((result.total || 0) / (limit || 1)),
    };
  } catch (error) {
    console.error('Error fetching district list:', error);
    throw new Error('Failed to fetch district list');
  }
}



  
    @GrpcMethod('MasterManagementService', 'UpdateGeneralDistrict')
    async updateDistrict(data: { id: string } & UpdateGeneralDistrictDto) {
      const { id, ...dto } = data;
      return this.districtService.updateDistrict(id, dto);
    }
  
    @GrpcMethod('MasterManagementService', 'DeleteGeneralDistrict')
   async  deleteDistrict(data: { ids: string[] }) {
     await this.districtService.deleteDistrict(data.ids); return {};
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
