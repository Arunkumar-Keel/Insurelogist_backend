import { Controller } from '@nestjs/common';
import { GeneralCoverageService } from './general-coverage.service';
import { GrpcMethod } from '@nestjs/microservices';
import { CreateGeneralCoveragesDto, UpdateCoveragedto } from './dto/general-coverage.dto';

@Controller('general-coverage')
export class GeneralCoverageController {
  constructor(private readonly generalCoverageService: GeneralCoverageService) { }

  @GrpcMethod('MasterManagementService', 'CreateGeneralCoverage')
  async createGeneralCoverage(data: CreateGeneralCoveragesDto) {
    return this.generalCoverageService.createGeneralCoverage(data);
  }

  @GrpcMethod('MasterManagementService', 'ListGeneralCoverageAll')
  async listGeneralCoverageAll(_: {}) {
    return this.generalCoverageService.listGeneralCoverageAll();
  }
  @GrpcMethod('MasterManagementService', 'GetGeneralCoverage')
  async getGeneralCoverage({ id }: { id: string }) {
    const coverage = await this.generalCoverageService.getGeneralCoverage(id);
    return { coverage };
  }

 @GrpcMethod('MasterManagementService', 'ListGeneralCoverage')
async listGeneralCoverage(data: { 
  page?: number; 
  limit?: number;
  active?: boolean;
  productId?: string;
  createdBy?: string;
  updatedBy?: string;
  deleted?: boolean;
  name?: string;
  description?: string;
  autoApply?: boolean;
  mandatory?: boolean;
  policyTypeId?: string;
  sort?: number;
}): Promise<{
  items: any[];
  total: number;
  currentPage: number;
  totalPages: number;
}> {
    
    const { 
      page = 1, 
      limit = 10, 
      active, 
      productId, 
      createdBy, 
      updatedBy, 
      deleted,
      name,
      description,
      autoApply,
      mandatory,
      policyTypeId,
      sort = 1
    } = data; 
    
    
    const result = await this.generalCoverageService.listGeneralCoverage(
      page, 
      limit, 
      {
        active,
        productId,
        createdBy,
        updatedBy,
        deleted,
        name,
        description,
        autoApply,
        mandatory,
        policyTypeId
      },
    );
    
    return {
      items: result.items || [],
      total: result.total || 0,
      currentPage: result.currentPage || page,
      totalPages: result.totalPages || Math.ceil((result.total || 0) / limit),
    };
  }


  @GrpcMethod('MasterManagementService', 'UpdateGeneralCoverage')
  async updateGeneralCoverage(data: { id: string } & UpdateCoveragedto) {
    const { id, ...dto } = data;
    return this.generalCoverageService.updateGeneralCoverage(id, dto);
  }

  @GrpcMethod('MasterManagementService', 'DeleteGeneralCoverage')
  deleteGeneralCoverage(data: { id: string }) {
    this.generalCoverageService.deleteGeneralCoverage(data.id); return {};
  }

  @GrpcMethod('MasterManagementService', 'GeneralCoverageSearch')
  async GeneralCoverageSearch({
    page,
    limit,
    search,
  }: {
    page: number;
    limit: number;
    search?: string;
  }) {
    return this.generalCoverageService.GeneralCoverageSearch({
      page: page || 1,
      limit: limit || 10,
      search,
    });
  }
}
