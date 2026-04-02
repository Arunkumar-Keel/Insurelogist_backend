import { Controller } from '@nestjs/common';
import { GrpcMethod } from '@nestjs/microservices';
import { CreatePreviousInsurerMasterDto, UpdatePreviousInsurerMasterDto } from '../model/dtos/prev-insurer-master.dto';
import { InsurerPreviousInsurerService } from './prev-insurer-master.service';
import { BusinessType } from '../../../../../libs/shared/src/enums/business-type.enum';

@Controller()
export class InsurerPreviousInsurerController {
  constructor(private readonly previousInsurerService: InsurerPreviousInsurerService) {}

  @GrpcMethod('MotorInsuranceService', 'CreateInsurerPreviousInsurer')
  async createPreviousInsurer(data: CreatePreviousInsurerMasterDto& { meta?: any }) {
    const result = await this.previousInsurerService.createPreviousInsurer(data);
    return { prevInsurer: result };
  }

  @GrpcMethod('MotorInsuranceService', 'GetInsurerPreviousInsurer')
  async getPreviousInsurer(data: { id: string ,meta?:any}) {
    const result = await this.previousInsurerService.getPreviousInsurer(data.id,data.meta);
    return { prevInsurer: result };
  }

  @GrpcMethod('MotorInsuranceService', 'GetInsurerPreviousInsurerByInsurerIds')
  async getPreviousInsurerByInsurerIds(data: { gInsurerId: string, gPrevInsId: string, meta?: any }) {
    const result = await this.previousInsurerService.getPreviousInsurerByInsurerIds(data.gInsurerId, data.gPrevInsId, data.meta);
    return { prevInsurer: result };
  }

  @GrpcMethod('MotorInsuranceService', 'UpdateInsurerPreviousInsurer')
  async updatePreviousInsurer(data: { id: string,meta?:any } & UpdatePreviousInsurerMasterDto) {
    const result = await this.previousInsurerService.updatePreviousInsurer(data);
    return { prevInsurer: result };
  }

  @GrpcMethod('MotorInsuranceService', 'ListInsurerPreviousInsurers')
  async listPreviousInsurers(data: { page: number; limit: number; filters?: any }) {
    const page = data.page || 1;
    const limit = data.limit || 10;
    const filterMap = data.filters || {};

    const servicePayload: any = {
      page,
      limit,
      searchTerm: filterMap.searchTerm,
      sortBy: filterMap.sortBy,
      sortOrder: (filterMap.sortOrder as 'asc' | 'desc') || 'desc',
      active: filterMap.active !== undefined ? filterMap.active === 'true' : undefined,
      deleted: filterMap.deleted ? filterMap.deleted === 'true' : false,
      dropdown: filterMap.dropdown ? filterMap.dropdown === 'true' : false,
      createdBy: filterMap.createdBy,
      updatedBy: filterMap.updatedBy,
    };

    if (filterMap.businessType && Object.values(BusinessType).includes(filterMap.businessType)) {
      servicePayload.businessType = filterMap.businessType as BusinessType;
    }

    const result = await this.previousInsurerService.listPreviousInsurers(servicePayload);
    return result;
  }

  @GrpcMethod('MotorInsuranceService', 'DeleteInsurerPreviousInsurer')
  async deletePreviousInsurer(data: { ids: string[],meta?:any }) {
    await this.previousInsurerService.deletePreviousInsurer(data.ids,data.meta);
    return { success: true };
  }
}