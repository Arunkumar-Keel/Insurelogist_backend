import { Controller } from '@nestjs/common';
import { GrpcMethod } from '@nestjs/microservices';
import { CreatePreviousInsurerMasterDto, UpdatePreviousInsurerMasterDto } from '../model/dtos/prev-insurer-master.dto';
import { InsurerPreviousInsurerService } from './prev-insurer-master.service';
import { BusinessType, BusinessTypeFromProto } from '../../../../../libs/shared/src/enums/business-type.enum';

@Controller()
export class InsurerPreviousInsurerController {
  constructor(private readonly previousInsurerService: InsurerPreviousInsurerService) {}

  @GrpcMethod('MotorInsuranceService', 'CreateInsurerPreviousInsurer')
  async createPreviousInsurer(data: any) {
    const dto: CreatePreviousInsurerMasterDto = {
      ...data,
      businessType: BusinessTypeFromProto[data.businessType as 0 | 1] as BusinessType,
    };
    
    const result = await this.previousInsurerService.createPreviousInsurer(dto);
    
    return {
      prevInsurer: {
        id: result.id,
        gInsurerId: result.gInsurerId,
        gPrevInsId: result.gPrevInsId,
        code: result.code,
        prevInsurerName: result.prevInsurerName,
        businessType: result.businessType, 
        isActive: result.isActive,
        isDeleted: result.isDeleted,
        createdAt: result.createdAt?.toISOString(),
        updatedAt: result.updatedAt?.toISOString(),
        deletedAt: result.deletedAt?.toISOString() || '',
      }
    };
  }

  @GrpcMethod('MotorInsuranceService', 'GetInsurerPreviousInsurer')
  async getPreviousInsurer(data: { id: string }) {
    const result = await this.previousInsurerService.getPreviousInsurer(data.id);
    
    return {
      prevInsurer: {
        id: result.id,
        gInsurerId: result.gInsurerId,
        gPrevInsId: result.gPrevInsId,
        code: result.code,
        prevInsurerName: result.prevInsurerName,
        businessType: result.businessType,
        isActive: result.isActive,
        isDeleted: result.isDeleted,
        createdAt: result.createdAt?.toISOString(),
        updatedAt: result.updatedAt?.toISOString(),
        deletedAt: result.deletedAt?.toISOString() || '',
      }
    };
  }

  @GrpcMethod('MotorInsuranceService', 'UpdateInsurerPreviousInsurer')
  async updatePreviousInsurer(data: any) {
    const dto: any = {
      ...data,
    };
    
    // Convert proto enum to string if provided
    if (data.businessType !== undefined && data.businessType !== null) {
      dto.businessType = BusinessTypeFromProto[data.businessType as 0 | 1] as BusinessType;
    }
    
    const result = await this.previousInsurerService.updatePreviousInsurer(dto);
    
    return {
      prevInsurer: {
        id: result.id,
        gInsurerId: result.gInsurerId,
        gPrevInsId: result.gPrevInsId,
        code: result.code,
        prevInsurerName: result.prevInsurerName,
        businessType: result.businessType,  
        isActive: result.isActive,
        isDeleted: result.isDeleted,
        createdAt: result.createdAt?.toISOString(),
        updatedAt: result.updatedAt?.toISOString(),
        deletedAt: result.deletedAt?.toISOString() || '',
      }
    };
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

    // Handle businessType filter
    if (filterMap.businessType !== undefined && filterMap.businessType !== null) {
      const businessTypeValue = filterMap.businessType;

      if (!isNaN(Number(businessTypeValue))) {
        const enumNum = Number(businessTypeValue);
        if (enumNum in BusinessTypeFromProto) {
          servicePayload.businessType = BusinessTypeFromProto[enumNum as 0 | 1] as BusinessType;
        }
      } else if (Object.values(BusinessType).includes(businessTypeValue as BusinessType)) {
        servicePayload.businessType = businessTypeValue as BusinessType;
      }
    }

    const { items, totalItems } = await this.previousInsurerService.listPreviousInsurers(servicePayload);
    const totalPages = Math.ceil(totalItems / limit);

    const convertedItems = items.map(item => ({
      id: item.id,
      gInsurerId: item.gInsurerId,
      gPrevInsId: item.gPrevInsId,
      code: item.code,
      prevInsurerName: item.prevInsurerName,
      businessType: item.businessType,  
      isActive: item.isActive,
      isDeleted: item.isDeleted,
      createdAt: item.createdAt?.toISOString(),
      updatedAt: item.updatedAt?.toISOString(),
      deletedAt: item.deletedAt?.toISOString() || '',
    }));

    return { 
      prevInsurers: convertedItems, 
      totalItems, 
      totalPages, 
      currentPage: page 
    };
  }

  @GrpcMethod('MotorInsuranceService', 'DeleteInsurerPreviousInsurer')
  async deletePreviousInsurer(data: { ids: string[] }) {
    await this.previousInsurerService.deletePreviousInsurer(data.ids);
    return { success: true };
  }
}