import { Controller } from '@nestjs/common';
import { RtoService } from './rto.service';
import { GrpcMethod } from '@nestjs/microservices';
import { CreateRTODto, UpdateRTODto } from './dto/rto.dto';

@Controller('rto')
export class RtoController {
  constructor(private readonly rtoService: RtoService) { }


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
    sortBy?: string;
    sortOrder?: "asc" | "desc";
    searchTerm?: string;
    dropdown?: boolean;
  }): Promise<{
    items: any[];
    total: number;
    page: number;
    limit: number;
  }> {
    const {
      displayName,
      cityId,
      districtId,
      stateId,
      rtoRegionId,
      iplRtoRegionId,
      rtoZoneId,
      iplRtoZoneId,
      page = 1,
      limit = 10,
      active,
      deleted = false,
      createdBy,
      updatedBy,
      sortBy = "createdAt",
      sortOrder = "desc",
      searchTerm,
      dropdown = false,
    } = dto;

    const filters: Record<string, any> = {
      displayName,
      cityId,
      districtId,
      stateId,
      rtoRegionId,
      iplRtoRegionId,
      rtoZoneId,
      iplRtoZoneId,
      active,
      deleted,
      createdBy,
      updatedBy,
    };

    const result = await this.rtoService.listRTO({
      page,
      limit,
      filters,
      sortBy,
      sortOrder,
      searchTerm,
      dropdown,
    });

    return {
      items: result.items ?? [],
      total: result.total ?? 0,
      page: result.page ?? page,
      limit: result.limit ?? limit,
    };
  }


  @GrpcMethod('MasterManagementService', 'UpdateRTO')
  async updateRTO(data: { id: string } & UpdateRTODto) {
    const { id, ...dto } = data;
    return this.rtoService.updateRTO(id, dto);
  }

  @GrpcMethod('MasterManagementService', 'DeleteRTO')
  async deleteRTO(data: { ids: string[] }) {
    await this.rtoService.deleteRTO(data.ids); return {};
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
