import { Controller } from '@nestjs/common';
import { GrpcMethod } from "@nestjs/microservices";
import { MmvService } from "./mmv.service";
import { CreateMakeDto, ListMakesDto, UpdateMakeDto } from "./dtos/motor-make.dto";
import { CreateModelDto, UpdateModelDto } from "./dtos/motor-model.dto";
import { CreateVariantDto, ListVariantsDto, UpdateVariantDto } from "./dtos/motor-variant.dto";


@Controller("mmv")
export class MmvController {
  constructor(private readonly vehicleService: MmvService) {}

@GrpcMethod("MasterManagementService", "CreateMake")
async createMake(data: CreateMakeDto) {
  const make = (await this.vehicleService.createMake(data)) as any;

  return {
    id: make.id,
    name: make.name,
    logo: make.logo ?? '',
    isActive: make.isActive,
    createdAt: make.createdAt.toISOString(),
    updatedAt: make.updatedAt.toISOString(),
  };
}

  @GrpcMethod("MasterManagementService", "GetMake")
  async getMake(data: { id: string }) {
    return this.vehicleService.getMake(data.id);
  }

  @GrpcMethod("MasterManagementService", "UpdateMake")
  async updateMake(data: { id: string } & UpdateMakeDto) {
    return this.vehicleService.updateMake(data);
  }

 @GrpcMethod('MasterManagementService', 'ListMakes')
async listMakes(payload: ListMakesDto): Promise<{
  items: any[];
  total: number;
  page: number;
  limit: number;
}> {
  const {
    page,
    limit,
    isActive,
    createdBy,
    updatedBy,
    sortBy,
    sortOrder,
    searchTerm,
    dropdown,
  } = payload;

const result = await this.vehicleService.listMakes({
  page: page ?? 0,      
  limit: limit ?? 0,    
  filters: { isActive, createdBy, updatedBy },
  sortBy,
  sortOrder,
  searchTerm,
  dropdown,
});
  return {
    items: result.items,
    total: result.totalItems,
    page: result.currentPage,
    limit: result.limit,
  };
}


  @GrpcMethod("MasterManagementService", "DeleteMake")
  async deleteMake(data: {ids: string[] }) {
    await this.vehicleService.deleteMake(data.ids);
    return {};
  }

  @GrpcMethod("MasterManagementService", "CreateModel")
  async createModel(data: CreateModelDto) {
    return this.vehicleService.createModel(data);
  }

  @GrpcMethod("MasterManagementService", "GetModel")
  async getModel(data: { id: string }) {
    return this.vehicleService.getModel(data.id);
  }

  @GrpcMethod("MasterManagementService", "UpdateModel")
  async updateModel(data: { id: string } & UpdateModelDto) {
    return this.vehicleService.updateModel(data);
  }

 @GrpcMethod("MasterManagementService", "ListModels")
async listModels(payload: {
  page?: number;
  limit?: number;
  isActive?: boolean;
  createdBy?: string;
  updatedBy?: string;
  motorCategoryId?: string; 
  motorMakeId?: string;     
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
  searchTerm?: string;
  dropdown?: boolean;
}): Promise<{
  items: any[];
  total: number;
  page: number;
  limit: number;
}> {
  const {
    page,
    limit,
    isActive,
    createdBy,
    updatedBy,
    motorCategoryId,
    motorMakeId,
    sortBy,
    sortOrder,
    searchTerm,
    dropdown,
  } = payload;

  const result = await this.vehicleService.listModels({
    page: page ?? 1,
    limit: limit ?? 10,
    filters: { isActive, createdBy, updatedBy, motorCategoryId, motorMakeId },
    sortBy,
    sortOrder,
    searchTerm,
    dropdown,
  });

  return {
    items: result.items,
    total: result.totalItems,
    page: result.currentPage,
    limit: result.limit,
  };
}



  @GrpcMethod("MasterManagementService", "DeleteModel")
  async deleteModel(data: { ids: string[] }) {
    await this.vehicleService.deleteModel(data.ids);
    return {};
  }

  @GrpcMethod("MasterManagementService", "CreateVariant")
  async createVariant(data: CreateVariantDto) {
    return this.vehicleService.createVariant(data);
  }

  @GrpcMethod("MasterManagementService", "GetVariant")
  async getVariant(data: { id: string }) {
    return this.vehicleService.getVariant(data.id);
  }

  @GrpcMethod("MasterManagementService", "UpdateVariant")
  async updateVariant(data: { id: string } & UpdateVariantDto) {
    return this.vehicleService.updateVariant(data);
  }

 @GrpcMethod("MasterManagementService", "ListVariants")
async listVariants(payload: ListVariantsDto) {
  const result = await this.vehicleService.listVariants({
    page: payload.page ?? 1,
    limit: payload.limit ?? 10,
    filters: {
      isActive: payload.isActive,
      motorModelId: payload.motorModelId,
      motorCategoryId: payload.motorCategoryId,
      fuelTypeId: payload.fuelTypeId,
    },
    sortBy: payload.sortBy,
    sortOrder: payload.sortOrder,
    searchTerm: payload.searchTerm,
    dropdown: payload.dropdown,
  });

  return {
    items: result.items,
    total: result.totalItems,
    page: result.currentPage,
    limit: result.limit,
    totalPages: result.totalPages,
  };
}


  @GrpcMethod("MasterManagementService", "DeleteVariant")
  async deleteVariant(data: { ids: string[] }) {
    await this.vehicleService.deleteVariant(data.ids);
    return {};
  }

  @GrpcMethod("MasterManagementService", "ParseVehicle")
  async parseVehicle(data: { query: string; top_k?: number }) {
    const topK = data.top_k || 1;

    const mmvs = await this.vehicleService.parseVehicle(data.query, topK);
    return mmvs;
  }
}
