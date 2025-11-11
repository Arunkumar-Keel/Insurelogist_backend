import { Controller } from '@nestjs/common';
import { DistrictService } from './district.service';
import { CreateGeneralDistrictDto, UpdateGeneralDistrictDto } from '../../motor-master/dtos/motor-general-district';
import { GrpcMethod } from '@nestjs/microservices';
import { ListGeneralDistrictDto } from './dto/district.dto';

@Controller('district')
export class DistrictController {
  constructor(private readonly districtService: DistrictService) { }

  @GrpcMethod('MasterManagementService', 'CreateGeneralDistrict')
  async createGeneraldistrict(data: CreateGeneralDistrictDto & { meta?: any }) {
    return this.districtService.createGeneralDistrict(data);
  }

  @GrpcMethod('MasterManagementService', 'GetGeneralDistrict')
  async getDistrict(payload: { id: string; meta?: any }) {
        const { id, meta } = payload;

    const state = await this.districtService.getDistrict(id,meta);
    return state;
  }


  @GrpcMethod('MasterManagementService', 'ListGeneralDistrict')
  async listDistrict(data: ListGeneralDistrictDto
  ) {
    const {
      page = 0,
      limit = 0,
      countryId,
      stateId,
      isActive,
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
          isActive,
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
  async updateDistrict(data: { id: string ,meta?: any} & UpdateGeneralDistrictDto) {
    const { id,meta, ...dto } = data;
    return this.districtService.updateDistrict(id, dto,meta);
  }

  @GrpcMethod('MasterManagementService', 'DeleteGeneralDistrict')
  async deleteDistrict(data: { ids: string[],meta?: any }) {
    await this.districtService.deleteDistrict(data.ids,data.meta); return {};
  }

  //     @GrpcMethod('MasterManagementService', 'DistrictSearch')
  //     async DistrictSearch({
  //       page,
  //       limit,
  //       search,
  //     }: {
  //       page: number;
  //       limit: number;
  //       search?: string;
  //     }) {
  //       return this.districtService.districtSearch({
  //         page: page || 1,
  //         limit: limit || 10,
  //         search,
  //       });
  //     }

}
