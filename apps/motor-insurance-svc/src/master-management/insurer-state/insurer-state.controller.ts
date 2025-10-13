import { Controller } from '@nestjs/common';
import { InsurerStateService } from './insurer-state.service';
import { GrpcMethod } from '@nestjs/microservices';
import { CreateInsurerStateDto, UpdateInsurerStateDto } from './dto/insurer-state.dto';

@Controller('insurer-state')
export class InsurerStateController {
  constructor(private readonly insurerStateService: InsurerStateService) {}

  @GrpcMethod('MotorInsuranceService', 'CreateInsurerState')
   async createInsurerState(data: CreateInsurerStateDto) {
     const created = await this.insurerStateService.createState(data);
     return { state: created };
   }
     
   @GrpcMethod('MotorInsuranceService', 'GetInsurerState')
   async getState({ id }: { id: string }) {
     const state = await this.insurerStateService.getState(id);
     return {state};
   }
    
  @GrpcMethod('MotorInsuranceService', 'ListInsurerState')
async listState(data: { 
  page?: number; 
  limit?: number; 
  countryId?: string;
  filters?: Record<string, any>;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
  searchTerm?: string;
  dropdown?: boolean;
}) {
  const page = data.page || 1;
  const limit = data.limit || 10;
  const countryId = data.countryId;
  const filters = data.filters || {};
  const sortBy = data.sortBy || 'name';
  const sortOrder = data.sortOrder || 'asc';
  const searchTerm = data.searchTerm;
  const dropdown = data.dropdown || false;

  const result = await this.insurerStateService.listStates(
    page, 
    limit, 
    countryId, 
    filters, 
    sortBy, 
    sortOrder, 
    searchTerm, 
    dropdown
  );

  return {
    items: result.items,
    totalItems: result.total,
    totalPages: result.totalPages,
    currentPage: result.currentPage,
    limit: result.limit,
  };
}
     
   @GrpcMethod('MotorInsuranceService', 'UpdateInsurerState')
   async updateState(data: { id: string } & UpdateInsurerStateDto) {
     const { id, ...dto } = data;
     return this.insurerStateService.updateState(id, dto);
   }
     
   @GrpcMethod('MotorInsuranceService', 'DeleteInsurerState')
   async deleteState(data: { ids: string[] }) {
     await this.insurerStateService.deleteState(data.ids); 
     return {};
   }
}
