import { Controller, NotFoundException } from '@nestjs/common';
import { GrpcMethod } from '@nestjs/microservices';
import { MotorMasterService } from './motor-master.service';
import { CreateMakeDto, UpdateMakeDto } from './dtos/motor-make.dto';
import { CreateModelDto, UpdateModelDto } from './dtos/motor-model.dto';
import { CreateVariantDto, UpdateVariantDto } from './dtos/motor-variant.dto';
import { CreateBodyStyleDto, UpdateBodyStyleDto } from './dtos/motor-body-style.dto';
import { CreateBodyTypeDto, UpdateBodyTypeDto } from './dtos/motor-body-type.dto';
import { CreateInsurerDto, UpdateInsurerDto } from './dtos/insurer-master.dto';
import { CreateGeneralBankDto } from './dtos/general-bank.dto';
import { CreateBranchWithAddressDto, UpdateBranchWithAddressDto } from './dtos/branch-address-map.dto';
import { PrismaService } from '../prisma/prisma.service';
@Controller()
export class MotorMasterController {
  constructor(private readonly vehicleService: MotorMasterService,
    // private readonly bulkUploadService: BulkUploadService,
         private readonly prisma: PrismaService

  ) { }

  @GrpcMethod('MasterManagementService', 'CreateMake')
  async createMake(data: CreateMakeDto) {
    return this.vehicleService.createMake(data);
  }

  @GrpcMethod('MasterManagementService', 'GetMake')
  async getMake(data: { iplMakeId: string }) {
    return this.vehicleService.getMake(data.iplMakeId);
  }

  @GrpcMethod('MasterManagementService', 'UpdateMake')
  async updateMake(data: { iplMakeId: string } & UpdateMakeDto) {
    return this.vehicleService.updateMake(data);
  }

  @GrpcMethod('MasterManagementService', 'ListMakes')
  async listMakes(_: {}) {
    return this.vehicleService.listMakes();
  }

  @GrpcMethod('MasterManagementService', 'DeleteMake')
  deleteMake(data: { iplMakeId: string }) {
    this.vehicleService.deleteMake(data.iplMakeId); return {};
  }

  @GrpcMethod('MasterManagementService', 'CreateModel')
  async createModel(data: CreateModelDto) {
    return this.vehicleService.createModel(data);
  }

  @GrpcMethod('MasterManagementService', 'GetModel')
  async getModel(data: { iplModelId: string }) {
    return this.vehicleService.getModel(data.iplModelId);
  }

  @GrpcMethod('MasterManagementService', 'UpdateModel')
  async updateModel(data: { iplModelId: string } & UpdateModelDto) {
    return this.vehicleService.updateModel(data);
  }

  @GrpcMethod('MasterManagementService', 'ListModels')
  async listModels(_: {}) {
    return this.vehicleService.listModels();
  }

  @GrpcMethod('MasterManagementService', 'DeleteModel')
  async deleteModel(data: { iplModelId: string }) {
    await this.vehicleService.deleteModel(data.iplModelId);
    return {};
  }

  @GrpcMethod('MasterManagementService', 'CreateVariant')
  async createVariant(data: CreateVariantDto) {
    return this.vehicleService.createVariant(data);
  }

  @GrpcMethod('MasterManagementService', 'GetVariant')
  async getVariant(data: { iplVariantId: string }) {
    return this.vehicleService.getVariant(data.iplVariantId);
  }

  @GrpcMethod('MasterManagementService', 'UpdateVariant')
  async updateVariant(data: { iplVariantId: string } & UpdateVariantDto) {
    return this.vehicleService.updateVariant(data);
  }

  @GrpcMethod('MasterManagementService', 'ListVariants')
  async listVariants(_: {}) {
    return this.vehicleService.listVariants();
  }

  @GrpcMethod('MasterManagementService', 'DeleteVariant')
  async deleteVariant(data: { iplVariantId: string }) {
    await this.vehicleService.deleteVariant(data.iplVariantId);
    return {};
  }

  @GrpcMethod('MasterManagementService', 'ParseVehicle')
  async parseVehicle(data: { query: string; top_k?: number }) {
    const topK = data.top_k || 1;


    const mmvs = await this.vehicleService.parseVehicle(data.query, topK);

    return mmvs;
  }

  // ---------------- BODY STYLE ----------------
  @GrpcMethod('MasterManagementService', 'CreateBodyStyle')
  async createBodyStyle(data: CreateBodyStyleDto) {
    return this.vehicleService.createBodyStyle(data);
  }

  @GrpcMethod('MasterManagementService', 'GetBodyStyle')
  async getBodyStyle(data: { id: string }) {
    console.log('dataaaa', data);
    
    return this.vehicleService.getBodyStyle(data.id);
  }

  @GrpcMethod('MasterManagementService', 'UpdateBodyStyle')
  async updateBodyStyle(data: { id: string } & UpdateBodyStyleDto) {
    console.log('id id did :', data.id);
    
    return this.vehicleService.updateBodyStyle(data);
  }

@GrpcMethod('MasterManagementService', 'ListBodyStyles')
async listBodyStyle(data: {
  page: number;
  limit: number;
  filters?: Record<string, string>;
}) {
  const page = data.page || 1;
  const limit = data.limit || 10;
  const filterMap = data.filters || {};

  // Convert string map to typed filters
  const servicePayload = {
    page,
    limit,
    searchTerm: filterMap.searchTerm,
    sortBy: filterMap.sortBy,
 sortOrder: (filterMap.sortOrder as 'asc' | 'desc') || 'desc',   
  active: filterMap.active === 'true',
    deleted: filterMap.deleted ? filterMap.deleted === 'true' : false, 
    bodyTypeId: filterMap.bodyTypeId,
    dropdown: filterMap.dropdown ? filterMap.dropdown === 'true' : false,
    createdBy: filterMap.createdBy,
    updatedBy: filterMap.updatedBy,
  };

  const { items, totalItems } = await this.vehicleService.listBodyStyle(servicePayload);

  const totalPages = Math.ceil(totalItems / limit);

  return {
    items,
    totalItems,
    totalPages,
    currentPage: page,
  };
}

  @GrpcMethod('MasterManagementService', 'DeleteBodyStyle')
  async deleteBodyStyle(data: { id: string }) {
    await this.vehicleService.deleteBodyStyle(data.id);
    return {};
  }

  // ---------------- BODY TYPE ----------------
  @GrpcMethod('MasterManagementService', 'CreateBodyType')
  async createBodyType(data: CreateBodyTypeDto) {
    return this.vehicleService.createBodyType(data);
  }

  @GrpcMethod('MasterManagementService', 'GetBodyType')
async getBodyType(data: { id: string }) {
  const { id } = data;   
  if (!id) throw new NotFoundException("ID is required");

  const bodyType = await this.prisma.motorBodyType.findUnique({ where: { id } });  
  if (!bodyType) throw new NotFoundException(`BodyType with ID ${id} not found`);
  return bodyType;
}


  @GrpcMethod('MasterManagementService', 'UpdateBodyType')
  async updateBodyType(data: { id: string } & UpdateBodyTypeDto) {
    return this.vehicleService.updateBodyType(data);
  }

  @GrpcMethod('MasterManagementService', 'ListBodyTypes')
  async listBodyType(data: { page: number; limit: number;   filters?: Record<string, string>; }) {
    const page = data.page || 1;
    const limit = data.limit || 10;
      const filterMap = data.filters || {};
      const servicePayload = {
    page,
    limit,
    searchTerm: filterMap.searchTerm,
    sortBy: filterMap.sortBy,
 sortOrder: (filterMap.sortOrder as 'asc' | 'desc') || 'desc',   
  active: filterMap.active === 'true',
    deleted: filterMap.deleted ? filterMap.deleted === 'true' : false, 
    dropdown: filterMap.dropdown ? filterMap.dropdown === 'true' : false,
    createdBy: filterMap.createdBy,
    updatedBy: filterMap.updatedBy,
  };
    const { items, totalItems } = await this.vehicleService.listBodyType(servicePayload);

    const totalPages = Math.ceil(totalItems / limit);

    return {
      items,
      totalItems,
      totalPages,
      currentPage: page,
    };
  }
  @GrpcMethod('MasterManagementService', 'DeleteBodyType')
  async deleteBodyType(data: { id: string }) {
    console.log('datwaaaaaaaaaaaaaaaaaaaaaa', data);
    
    await this.vehicleService.deleteBodyType(data.id);
    return {};
  }



  // ---------------- Insurer Master ----------------
  @GrpcMethod('MasterManagementService', 'CreateInsurer')
  async createInsurerMaster(data: CreateInsurerDto) {
 const result  = await    this.vehicleService.createInsurerMaster(data);
       return {
    id: result.id,
    iplInsurerId: result.iplInsurerId,
    companyName: result.companyName,
    companyCode: result.companyCode,
    companyType: result.companyType,
    iplIntegrated: result.iplIntegrated,
    websiteUrl: result.websiteUrl,
    sortOrder: result.sortOrder,
    active: result.active,
    deleted: result.deleted,
    createdBy: result.createdBy || '',
    updatedBy: result.updatedBy || '',
    createdAt: result.createdAt.toISOString(),
    updatedAt: result.updatedAt.toISOString(),
  };
  }

  @GrpcMethod('MasterManagementService', 'GetInsurer')

  async getInsurerMaster(data: { id: string }) {
    console.log('datgaaaaaaaa',data);
    
    return this.vehicleService.getInsurerMaster(data.id);
  }
@GrpcMethod('MasterManagementService', 'GetInsurerByIplId')
async getInsurerByIplId(data: { iplInsurerId: string }) {
  return this.vehicleService.getInsurerByIplId(data.iplInsurerId);
}
  @GrpcMethod('MasterManagementService', 'UpdateInsurer')
  async updateInsurerMaster(data: { id: string } & UpdateInsurerDto) {
    return this.vehicleService.updateInsurerMaster(data);
  }

  @GrpcMethod('MasterManagementService', 'ListInsurers')
  async listInsurerMaster(data: { page: number; limit: number; filters?: Record<string, string>; }) {
    const page = data.page || 1;
    const limit = data.limit || 10;
    const filterMap = data.filters || {};
   

     const servicePayload = {
    page,
    limit,
    searchTerm: filterMap.searchTerm,
    sortBy: filterMap.sortBy,
    sortOrder: (filterMap.sortOrder as 'asc' | 'desc') || 'desc',   
    active: filterMap.active === 'true',
    deleted: filterMap.deleted ? filterMap.deleted === 'true' : false, 
    iplIntegrated : filterMap.iplIntegrated  ? filterMap.iplIntegrated === 'true' : undefined,
    dropdown: filterMap.dropdown ? filterMap.dropdown === 'true' : false,
    createdBy: filterMap.createdBy,
    updatedBy: filterMap.updatedBy,
  };
    const { items, totalItems } = await this.vehicleService.listInsurerMaster(servicePayload);

    const totalPages = Math.ceil(totalItems / limit);

    return {
      items,
      totalItems,
      totalPages,
      currentPage: page,
    };
  }
  @GrpcMethod('MasterManagementService', 'DeleteInsurer')
  async deleteInsurerMaster(data: { id: string }) {
    await this.vehicleService.deleteInsurerMaster(data.id);
    return {};
  }
  
   // ---------------- General Bank ----------------
  @GrpcMethod('MasterManagementService', 'CreateGeneralBank')
  async CreateGeneralBank(data: CreateGeneralBankDto) {
    return this.vehicleService.createGeneralBank(data);
  }

  @GrpcMethod('MasterManagementService', 'GetGeneralBank')
  async getGeneralBank(data: { id: string }) {
    return this.vehicleService.getGeneralBank(data.id);
  }

  @GrpcMethod('MasterManagementService', 'UpdateGeneralBank')
  async updateGeneralBank(data: { id: string } & UpdateBodyTypeDto) {
    return this.vehicleService.updateBank(data);
  }

 @GrpcMethod('MasterManagementService', 'ListGeneralBank')
  async listGeneralBank(data: { page: number; limit: number ; filters?: Record<string, string>; }) {
  const page = data.page || 1;
  const limit = data.limit || 10;
   const filterMap = data.filters || {};
 const servicePayload = {
    page,
    limit,
    searchTerm: filterMap.searchTerm,
    sortBy: filterMap.sortBy,
    sortOrder: (filterMap.sortOrder as 'asc' | 'desc') || 'desc',   
    active: filterMap.active === 'true',
    deleted: filterMap.deleted ? filterMap.deleted === 'true' : false, 
    dropdown: filterMap.dropdown ? filterMap.dropdown === 'true' : false,
    createdBy: filterMap.createdBy,
    updatedBy: filterMap.updatedBy,
  };
  const { items, totalItems } = await this.vehicleService.listGeneralBank(servicePayload);
  const totalPages = Math.ceil(totalItems / limit);

  return {
    items,
    totalItems,
    totalPages,
    currentPage: page,
  };
 }
  @GrpcMethod('MasterManagementService', 'DeleteGeneralBank')
  async deleteGeneralBank(data: { id: string }) {
    await this.vehicleService.deleteGeneralBank(data.id);
    return {};
  }
  //------------------ Branch + Address ----------------------------------------

@GrpcMethod('MasterManagementService', 'CreateBranch')
async createBranch(dto: { branchWithAddress: CreateBranchWithAddressDto }) {
  const { branch, address } = dto.branchWithAddress;
  const result = await this.vehicleService.createBranchWithAddress({ branch, address });
  return { branch: { branch: result.branch, address: result.address } };
}

  @GrpcMethod('MasterManagementService', 'GetBranch')
  async getBranch(data: { id: string }) {
    return this.vehicleService.getBranchWithAddress(data.id);
  }

  @GrpcMethod('MasterManagementService', 'UpdateBranch')
  async updateBranch(data: UpdateBranchWithAddressDto) {    
    const result = await  this.vehicleService.updateBranch(data);
    console.log('result', result)
    return result
  }

  @GrpcMethod('MasterManagementService', 'ListBranches')
  async listBranch(data: { page: number; limit: number ;   filters?: Record<string, string>; }) {
    const page = data.page || 1;
    const limit = data.limit || 10;
     const filterMap = data.filters || {};

   const servicePayload = {
    page,
    limit,
    searchTerm: filterMap.searchTerm,
    sortBy: filterMap.sortBy,
    sortOrder: (filterMap.sortOrder as 'asc' | 'desc') || 'desc',   
    active: filterMap.active === 'true',
    deleted: filterMap.deleted ? filterMap.deleted === 'true' : false, 
    bankId: filterMap.bankId,
   entityTypeId: filterMap.entityTypeId,
    pinCodeId: filterMap.pinCodeId,
    cityId: filterMap.cityId,
    districtId: filterMap.districtId,
    stateId: filterMap.stateId,
    countryId: filterMap.countryId,
    dropdown: filterMap.dropdown ? filterMap.dropdown === 'true' : false,
    createdBy: filterMap.createdBy,
    updatedBy: filterMap.updatedBy,
  };


    const { items, totalItems } = await this.vehicleService.listBranch(servicePayload);
    const totalPages = Math.ceil(totalItems / limit);

    return { items, totalItems, totalPages, currentPage: page };
  }

  @GrpcMethod('MasterManagementService', 'DeleteBranch')
  async deleteBranch(data: { id: string }) {
    await this.vehicleService.deleteBranch(data.id);
    return {};
  }
}


