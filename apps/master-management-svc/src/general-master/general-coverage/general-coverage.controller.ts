import { Controller } from '@nestjs/common';
import { GeneralCoverageService } from './general-coverage.service';
import { GrpcMethod } from '@nestjs/microservices';
import { CreateGeneralCoveragesDto, ListCoveragedto, UpdateCoveragedto } from './dto/general-coverage.dto';

@Controller('general-coverage')
export class GeneralCoverageController {
  constructor(private readonly generalCoverageService: GeneralCoverageService) { }

  @GrpcMethod('MasterManagementService', 'CreateGeneralCoverage')
  async createGeneralCoverage(data: CreateGeneralCoveragesDto & { meta?: any }) {
    const coverage= await this.generalCoverageService.createGeneralCoverage(data);
    return {coverage}
  }

 
  @GrpcMethod('MasterManagementService', 'GetGeneralCoverage')
  async getGeneralCoverage(payload: { id: string;meta?: any }) {
        const { id, meta } = payload;

    const coverage = await this.generalCoverageService.getGeneralCoverage(id,meta);
    return { coverage };
  }

@GrpcMethod('MasterManagementService', 'ListGeneralCoverage')
async listGeneralCoverage(data: ListCoveragedto): Promise<{
  items: any[];
  total: number;
  currentPage: number;
  totalPages: number;
}> {
  const { 
    page = 1, 
    limit = 10, 
    isActive, 
    productId, 
    categoryId,
    coverageTypeId,
    createdBy, 
    updatedBy, 
    deleted,
    name,
    description,
    autoApply,
    mandatory,
    policyTypeId,
    sortBy = 'createdAt',
    sortOrder = 'desc',
    searchTerm,
    dropdown = false,
    motorCategoryId
  } = data; 

  const filters = {
    isActive,
    productId,
    createdBy,
    updatedBy,
    deleted,
    name,
    description,
    autoApply,
    mandatory,
    policyTypeId,
    categoryId,
    coverageTypeId,
    motorCategoryId
  };

  
  

  const result = await this.generalCoverageService.listGeneralCoverage(
    page, 
    limit, 
    filters,
    sortBy,
    sortOrder,
    searchTerm,
    dropdown
  );

  console.log(result,"result");
  

  return {
    items: result.items || [],
    total: result.total || 0,
    currentPage: result.currentPage || page,
    totalPages: result.totalPages || Math.ceil((result.total || 0) / limit),
  };
}


  @GrpcMethod('MasterManagementService', 'UpdateGeneralCoverage')
  async updateGeneralCoverage(data: { id: string,meta?: any  } & UpdateCoveragedto) {
    const { id, meta, ...dto } = data;
    const coverage=await this.generalCoverageService.updateGeneralCoverage(id, dto,meta);
    return {coverage}
  }

 @GrpcMethod('MasterManagementService', 'DeleteGeneralCoverage')
async deleteGeneralCoverage(data: { ids: string[],meta?: any }) {
  return await this.generalCoverageService.deleteGeneralCoverage(data.ids,data.meta);
}


//   @GrpcMethod('MasterManagementService', 'GeneralCoverageSearch')
//   async GeneralCoverageSearch({
//     page,
//     limit,
//     search,
//   }: {
//     page: number;
//     limit: number;
//     search?: string;
//   }) {
//     return this.generalCoverageService.GeneralCoverageSearch({
//       page: page || 1,
//       limit: limit || 10,
//       search,
//     });
//   }
}
