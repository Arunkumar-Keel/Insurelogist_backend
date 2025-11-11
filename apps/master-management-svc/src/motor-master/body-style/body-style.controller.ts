import { Controller } from '@nestjs/common';
import { BodyStyleService } from './body-style.service';
import { GrpcMethod } from '@nestjs/microservices';
import { CreateBodyStyleDto, UpdateBodyStyleDto } from '../dtos/motor-body-style.dto';

@Controller('body-style')
export class BodyStyleController {
  constructor(private readonly bodyStyleService: BodyStyleService) {}
  @GrpcMethod('MasterManagementService', 'CreateBodyStyle')
  async createBodyStyle(data: CreateBodyStyleDto & { meta?: any }) {
    return this.bodyStyleService.createBodyStyle(data);
  }

  @GrpcMethod('MasterManagementService', 'GetBodyStyle')
  async getBodyStyle(data: { id: string;meta?: any }) {
    return this.bodyStyleService.getBodyStyle(data.id,data.meta);
  }

  @GrpcMethod('MasterManagementService', 'UpdateBodyStyle')
  async updateBodyStyle(data: { id: string;meta?: any } & UpdateBodyStyleDto) {
  const { id, meta, ...dto } = data; 
  return this.bodyStyleService.updateBodyStyle({ ...dto, id }, meta);
  }

  @GrpcMethod('MasterManagementService', 'ListBodyStyles')
  async listBodyStyle(data: {
    page: number;
    limit: number;
    filters?: Record<string, string>;
  }) {
    const page = data.page || 1;
    const limit = data.limit || 10;
    const filterMap = data.filters || {};

    // Convert string map to typed filters
    const servicePayload = {
      page,
      limit,
      searchTerm: filterMap.searchTerm,
      sortBy: filterMap.sortBy,
      sortOrder: (filterMap.sortOrder as 'asc' | 'desc') || 'desc',
      isActive: filterMap.isActive !== undefined ? filterMap.isActive === 'true' : undefined,
      isDeleted: filterMap.deleted ? filterMap.isDeleted === 'true' : false,
      bodyTypeId: filterMap.bodyTypeId,
      dropdown: filterMap.dropdown ? filterMap.dropdown === 'true' : false,
      createdBy: filterMap.createdBy,
      updatedBy: filterMap.updatedBy,
    };

    const { items, totalItems } = await this.bodyStyleService.listBodyStyle(servicePayload);

    const totalPages = Math.ceil(totalItems / limit);

    return {
      items,
      totalItems,
      totalPages,
      currentPage: page,
    };
  }

  @GrpcMethod('MasterManagementService', 'DeleteBodyStyle')
  async deleteBodyStyle(data: {ids: string[],meta?: any }) {
    await this.bodyStyleService.deleteBodyStyle(data.ids,data.meta);
    return {};
  }

 
}
