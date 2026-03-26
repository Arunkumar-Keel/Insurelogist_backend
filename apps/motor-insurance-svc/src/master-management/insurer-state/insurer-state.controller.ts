import { Controller } from '@nestjs/common';
import { InsurerStateService } from './insurer-state.service';
import { GrpcMethod } from '@nestjs/microservices';
import { CreateInsurerStateDto, UpdateInsurerStateDto } from './dto/insurer-state.dto';

@Controller('insurer-state')
export class InsurerStateController {
  constructor(private readonly insurerStateService: InsurerStateService) {}

  @GrpcMethod('MotorInsuranceService', 'CreateInsurerState')
  async createInsurerState(data: CreateInsurerStateDto & { meta?: any }) {
     const { meta, ...dto } = data;
    const created = await this.insurerStateService.createState(dto, meta);
    return { state : created };
  }
     
  @GrpcMethod('MotorInsuranceService', 'GetInsurerState')
  async getState(payload: { id: string ;meta?: any }) {
    const { id, meta } = payload;
    const state = await this.insurerStateService.getState(id,meta);
    return { state : state };
  }

  @GrpcMethod('MotorInsuranceService', 'GetStateByInsurer')
async getStateByInsurerId(payload: { gInsurerId: string; gStateId: string}) {
  const { gInsurerId, gStateId } = payload;
  const state = await this.insurerStateService.getStateByInsurerId(
    gInsurerId,
    gStateId,
  );
  return { state };
}
    
@GrpcMethod('MotorInsuranceService', 'ListInsurerStates')
async listState(data: { 
  page?: number; 
  limit?: number; 
  iCountryId?: string;
  isActive?: boolean;  
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
  searchTerm?: string;
  dropdown?: boolean;
}) {
  const page = data.page || 1;
  const limit = data.limit || 10;
  const iCountryId = data.iCountryId;
  const sortBy = data.sortBy || 'createdAt';
  const sortOrder = data.sortOrder || 'desc';
  const searchTerm = data.searchTerm;
  const dropdown = data.dropdown || false;

  const filters: Record<string, any> = {};
  if (data.isActive !== undefined) {  
    filters.isActive = data.isActive; 
  }

  const result = await this.insurerStateService.listStates(
    page, 
    limit, 
    iCountryId, 
    filters, 
    sortBy, 
    sortOrder, 
    searchTerm, 
    dropdown
  );

  return {
    items: result.items,
    total: result.total,
    totalItems: result.total,
    totalPages: result.totalPages,
    currentPage: result.currentPage,
    limit: result.limit,
  };
}
     
  @GrpcMethod('MotorInsuranceService', 'UpdateInsurerState')
  async updateState(data: { id: string,meta?: any } & UpdateInsurerStateDto) {
    const { id,meta, ...dto } = data;
    const update = await this.insurerStateService.updateState(id, dto,meta);
        return { state : update };

  }
     
  @GrpcMethod('MotorInsuranceService', 'DeleteInsurerState')
  async deleteState(data: { ids: string[] ,meta?: any}) {
    await this.insurerStateService.deleteState(data.ids,data.meta); 
    return {};
  }
}