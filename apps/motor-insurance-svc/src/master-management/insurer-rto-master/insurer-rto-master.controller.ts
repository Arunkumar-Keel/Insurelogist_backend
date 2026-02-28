import { Controller } from '@nestjs/common';
import { GrpcMethod } from '@nestjs/microservices';
import { InsurerRtoMasterService } from './insurer-rto-master.service';
import { CreateInsurerRtoDto, UpdateInsurerRtoDto } from './dto/insurer-rto-master.dto';

@Controller('insurer-rto-master')
export class InsurerRtoMasterController {
  constructor(private readonly insurerRtoMasterService: InsurerRtoMasterService) { }

  @GrpcMethod('MotorInsuranceService', 'CreateInsurerRto')
  async createInsurerRto(data: CreateInsurerRtoDto & { meta?: any }) {
    const created = await this.insurerRtoMasterService.createRto(data);
    return { rto: created };
  }

  @GrpcMethod('MotorInsuranceService', 'GetInsurerRto')
  async getRto(payload: { id: string, meta?: any }) {
    const { id, meta } = payload;
    const rto = await this.insurerRtoMasterService.getRto(id, meta);
    return { rto };
  }

  @GrpcMethod('MotorInsuranceService', 'GetByInsurerAndRto')
  async getByInsurerAndRto(payload: { gInsurerId: string, rtoId?: any }) {
    const { gInsurerId, rtoId } = payload;
    const rto = await this.insurerRtoMasterService.getByInsurerAndRto(gInsurerId, rtoId);
    return rto ;
  }
  
  @GrpcMethod('MotorInsuranceService', 'ListInsurerRtos')
  async listRto(data: {
    page: number;
    limit: number;
    filters?: Record<string, string>;
  }) {
    const page = data.page || 1;
    const limit = data.limit || 10;
    const filterMap = data.filters || {};


    const servicePayload = {
      page,
      limit,
      searchTerm: filterMap.searchTerm,
      sortBy: filterMap.sortBy,
      sortOrder: (filterMap.sortOrder as 'asc' | 'desc') || 'desc',
      active: filterMap.active !== undefined ? filterMap.active === 'true' : undefined,
      deleted: filterMap.deleted ? filterMap.deleted === 'true' : false,
      iCityId: filterMap.iCityId,
      iRtoRegionId: filterMap.iRtoRegionId,
      iRtoZoneId: filterMap.iRtoZoneId,
      dropdown: filterMap.dropdown ? filterMap.dropdown === 'true' : false,
      createdBy: filterMap.createdBy,
      updatedBy: filterMap.updatedBy,
    };

    const { items, totalItems } = await this.insurerRtoMasterService.listRto(servicePayload);
    const totalPages = Math.ceil(totalItems / limit);


    return {
      items,
      totalItems,
      totalPages,
      currentPage: page,
    };
  }

  @GrpcMethod('MotorInsuranceService', 'UpdateInsurerRto')
  async updateRto(data: { id: string, meta?: any } & UpdateInsurerRtoDto) {
    const { id, ...dto } = data;
    const updated = await this.insurerRtoMasterService.updateRto(id, dto);
    return { rto: updated };
  }

  @GrpcMethod('MotorInsuranceService', 'DeleteInsurerRto')
  async deleteRto(data: { ids: string[]; deletedBy?: string, meta?: any }) {
    const result = await this.insurerRtoMasterService.deleteRtos(data.ids, data.meta);
    return {};
  }
}
