import { Controller } from '@nestjs/common';
import { GrpcMethod } from '@nestjs/microservices';
import { InsurerCoverageService } from './insurer-coverage.service';
import {
  CreateInsurerCoverageDto,
  UpdateInsurerCoverageDto,
} from './dto/insurer-coverage.dto';

@Controller('insurer-coverage')
export class InsurerCoverageController {
  constructor(private readonly insurerCoverageService: InsurerCoverageService) {}

  @GrpcMethod('MotorInsuranceService', 'CreateInsurerCoverage')
  async createInsurerCoverage(data: CreateInsurerCoverageDto & { meta?: any }) {
    
    const create = await this.insurerCoverageService.createInsurerCoverage(data);
    return {coverage : create}
  }

  @GrpcMethod('MotorInsuranceService', 'GetInsurerCoverage')
  async getInsurerCoverage(payload:  { id: string;meta?: any  }) {
    const { id, meta } = payload;
    const coverage = await this.insurerCoverageService.getInsurerCoverage(id,meta);
    return { coverage };
  }
 @GrpcMethod('MotorInsuranceService', 'GetInsurerCoverages')
  async getInsurerCoverageByInsurer(payload:  { gCoverageId: string; gInsurerId: string }) {
  const { gCoverageId, gInsurerId } = payload;
    const coverage = await this.insurerCoverageService.getInsurerCoverages(gCoverageId, gInsurerId);
    return coverage ;
  }
@GrpcMethod('MotorInsuranceService', 'ListInsurerCoverage')
async listInsurerCoverage(data: {
  page?: number;
  limit?: number;
  isActive?: boolean;
  deleted?: boolean; 
  gInsurerId?: string;
  gCoverageTypeId?: string;
  gProductId?: string;
  gPolicyTypeId?: string;
  iCoverageId?: string;
  createdBy?: string;   
  updatedBy?: string; 
  searchTerm?: string;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
  dropdown?: boolean;
}) {
  const validatedPage = Math.max(1, Number(data.page) || 1);
  const validatedLimit = Math.max(1, Number(data.limit) || 10);
  
  const {
    isActive,
    deleted,
    gInsurerId,
    gCoverageTypeId,
    gProductId,
    gPolicyTypeId,
    createdBy,
    updatedBy,
    searchTerm,
    sortBy = 'createdAt',
    sortOrder = 'desc',
    dropdown = false,
  } = data;

  const filters = {
    isActive,
    deleted,
    gInsurerId,
    gCoverageTypeId,
    gProductId,
    gPolicyTypeId,
    createdBy,
    updatedBy,
  };
  
  const result = await this.insurerCoverageService.listInsurerCoverage(
    validatedPage,
    validatedLimit,
    filters,
    sortBy,
    sortOrder,
    searchTerm,
    dropdown,
  );

  return {
    items: result.items || [],
    total: result.total || 0,
    currentPage: result.currentPage || validatedPage,
    totalPages: result.totalPages || Math.ceil((result.total || 0) / validatedLimit),
  };
}


  @GrpcMethod('MotorInsuranceService', 'UpdateInsurerCoverage')
  async updateInsurerCoverage(data: { id: string,meta?: any } & UpdateInsurerCoverageDto) {
    const { id, meta, ...dto } = data;
    const update = await this.insurerCoverageService.updateInsurerCoverage(id, dto,meta);
        return {coverage : update}
  }

  @GrpcMethod('MotorInsuranceService', 'DeleteInsurerCoverage')
  async deleteInsurerCoverage(data: { ids: string[],meta?: any }) {
    return this.insurerCoverageService.deleteInsurerCoverage(data.ids,data.meta);
  }
}
