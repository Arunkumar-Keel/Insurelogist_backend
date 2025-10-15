import { Controller } from '@nestjs/common';
import { InsurerCoverageService } from './insurer-coverage.service';
import { GrpcMethod } from '@nestjs/microservices';
import { CreateInsurerCoverageDto, UpdateInsurerCoverageDto } from './dto/insurer-coverage.dto';

@Controller('insurer-coverage')
export class InsurerCoverageController {
  constructor(private readonly insurerCoverageService: InsurerCoverageService) {}

  @GrpcMethod('MotorInsuranceService', 'CreateInsurerCoverage')
   async createInsurerCoverage(data: CreateInsurerCoverageDto) {
     return this.insurerCoverageService.createInsurerCoverage(data);
   }
 
  
   @GrpcMethod('MotorInsuranceService', 'GetInsurerCoverage')
   async getInsurerCoverage({ id }: { id: string }) {
     const coverage = await this.insurerCoverageService.getInsurerCoverage(id);
     return { coverage };
   }
 
 @GrpcMethod('MotorInsuranceService', 'ListInsurerCoverage')
 async listInsurerCoverage(data: { 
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
   searchTerm?: string;
   sortBy?: string;
   sortOrder?: 'asc' | 'desc';
   dropdown?: boolean;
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
     sortBy = 'createdAt',
     sortOrder = 'desc',
     searchTerm,
     dropdown = false
   } = data; 
 
   const filters = {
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
   };
 
   const result = await this.insurerCoverageService.listInsurerCoverage(
     page, 
     limit, 
     filters,
     sortBy,
     sortOrder,
     searchTerm,
     dropdown
   );
 
   return {
     items: result.items || [],
     total: result.total || 0,
     currentPage: result.currentPage || page,
     totalPages: result.totalPages || Math.ceil((result.total || 0) / limit),
   };
 }
 
 
   @GrpcMethod('MotorInsuranceService', 'UpdateInsurerCoverage')
   async updateInsurerCoverage(data: { id: string } & UpdateInsurerCoverageDto) {
     const { id, ...dto } = data;
     return this.insurerCoverageService.updateInsurerCoverage(id, dto);
   }
 
  @GrpcMethod('MotorInsuranceService', 'DeleteInsurerCoverage')
 async deleteInsurerCoverage(data: { ids: string[] }) {
   return await this.insurerCoverageService.deleteInsurerCoverage(data.ids);
 }
 
}
