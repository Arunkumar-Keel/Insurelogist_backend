import { Controller } from '@nestjs/common';
import { RtoService } from './rto.service';
import { GrpcMethod } from '@nestjs/microservices';
import { CreateRTODto, ListRTODTO, UpdateRTODto } from './dto/rto.dto';

@Controller('rto')
export class RtoController {
  constructor(private readonly rtoService: RtoService) { }


  @GrpcMethod('MasterManagementService', 'CreateRTO')
  async createRTO(data: CreateRTODto & { meta?: any }) {
    return this.rtoService.createRTO(data);
  }

  @GrpcMethod('MasterManagementService', 'GetRTO')
  async getRTO(data: { id: string ;meta?: any}) {
    console.log(data,"jnnjnjnjjn")
    const rto = await this.rtoService.getRTO(data.id,data.meta);
    return rto;
  }
  
@GrpcMethod('MasterManagementService', 'GetRTOByCode')
  async getRTOByCode(data: { code: string}) {
    const rto = await this.rtoService.getRTOByCode(data.code);
    return rto;
  }
  @GrpcMethod('MasterManagementService', 'ListRTO')
  async listRTO(dto: ListRTODTO): Promise<{
    items: any[];
    total: number;
    page: number;
    limit: number;
  }> {
    const {
      displayName,
      cityId,
      rtoRegionId,
      page = 1,
      limit = 10,
      isActive,
      isDeleted = false,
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
      rtoRegionId,
      isActive,
      isDeleted,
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
  async updateRTO(data: { id: string,meta?: any } & UpdateRTODto) {
    const { id,meta, ...dto } = data;
   const rto=await this.rtoService.updateRTO(id, dto,meta);
   return rto
  }

  @GrpcMethod('MasterManagementService', 'DeleteRTO')
  async deleteRTO(data: { ids: string[],meta?: any }) {
    await this.rtoService.deleteRTO(data.ids,data.meta); return {};
  }

//   @GrpcMethod('MasterManagementService', 'RTOSearch')
//   async RTOSearch(dto: {
//     page?: number;
//     limit?: number;
//     search?: string;
//   }) {
//     return this.rtoService.RTOSearch({
//       page: dto.page || 1,
//       limit: dto.limit || 10,
//       search: dto.search,
//     });
//   }

}
