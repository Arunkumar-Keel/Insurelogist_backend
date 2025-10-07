import { Injectable, OnModuleInit, Inject } from '@nestjs/common';
import type { ClientGrpc } from '@nestjs/microservices';
import { Observable, firstValueFrom } from 'rxjs';
import { CreateMakeDto, UpdateMakeDto } from './dtos/motor-make.dto';
import { CreateModelDto, UpdateModelDto } from './dtos/motor-model.dto';
import { CreateVariantDto, UpdateVariantDto } from './dtos/motor-variant.dto';
import { VehicleMake } from './interfaces/motor-make.interface';
import { VehicleModel } from './interfaces/motor-model.interface';
import { VehicleVariant } from './interfaces/motor-variant.interface';
import { ParseVehicleResponseDto } from './dtos/motor-mmv.dto';
import { CreateBodyTypeDto, UpdateBodyTypeDto } from './dtos/motor-body-type.dto';
import { VehicleBodyType } from './interfaces/motor-body-type';
import { VehicleBodyStyle } from './interfaces/motor-body-style';
import { CreateBodyStyleDto, UpdateBodyStyleDto } from './dtos/motor-body-style.dto';
import { CreateInsurerDto, UpdateInsurerDto } from './dtos/insurer-master.dto';
import {  insurerMaster } from './interfaces/insurer-master.interface';
import { CreateGeneralBankDto, UpdateGeneralBankDto } from './dtos/general-bank.dto';
import { GeneralBankInterface } from './interfaces/general-bank.interface';
import { CreateBranchRequestDto, CreateBranchWithAddressDto, UpdateBranchWithAddressDto } from './dtos/branch-address-map.dto';
import { BranchWithAddress } from './interfaces/branch-address-map.interface';

interface IMasterManagementServiceGrpc {
  createMake(data: CreateMakeDto): Observable<VehicleMake>;
  getMake(data: { iplMakeId: string }): Observable<VehicleMake>;
  listMakes(data: {}): Observable<{ items: VehicleMake[] }>;
  updateMake(data: { iplMakeId: string } & UpdateMakeDto): Observable<VehicleMake>;
  deleteMake(data: { iplMakeId: string }): Observable<{}>;

  createModel(data: CreateModelDto): Observable<VehicleModel>;
  getModel(data: { iplModelId: string }): Observable<VehicleModel>;
  listModels(data: {}): Observable<{ items: VehicleModel[] }>;
  updateModel(data: { iplModelId: string } & UpdateModelDto): Observable<VehicleModel>;
  deleteModel(data: { iplModelId: string }): Observable<{}>;

  createVariant(data: CreateVariantDto): Observable<VehicleVariant>;
  getVariant(data: { iplVariantId: string }): Observable<VehicleVariant>;
  listVariants(data: {}): Observable<{ items: VehicleVariant[] }>;
  updateVariant(data: { iplVariantId: string } & UpdateVariantDto): Observable<VehicleVariant>;
  deleteVariant(data: { iplVariantId: string }): Observable<{}>;

  parseVehicle(data: { query: string; top_k?: number }): Observable<ParseVehicleResponseDto>;


  createBodyStyle(data: CreateBodyStyleDto): Observable<VehicleBodyStyle>;
  getBodyStyle(data: { iplBodyStyleId: string }): Observable<VehicleBodyStyle>;
  listBodyStyles(data: { page: number; limit: number }): Observable<{
    items: VehicleBodyStyle[];
    totalItems: number;
    currentPage: number;
    totalPages: number;
  }>;
  updateBodyStyle(data: { iplBodyStyleId: string } & UpdateModelDto): Observable<VehicleBodyStyle>;
  deleteBodyStyle(data: { iplBodyStyleId: string }): Observable<{}>;


  createBodyType(data: CreateBodyTypeDto): Observable<VehicleBodyType>;
  getBodyType(data: { iplBodyTypeId: string }): Observable<VehicleBodyType>;
  listBodyTypes(data: { page: number; limit: number }): Observable<{
    items: VehicleBodyType[];
    totalItems: number;
    currentPage: number;
    totalPages: number;
  }>;

  updateBodyType(data: { iplBodyTypeId: string } & UpdateModelDto): Observable<VehicleBodyType>;
  deleteBodyType(data: { iplBodyTypeId: string }): Observable<{}>;



  createInsurer(data: CreateInsurerDto): Observable<insurerMaster>;
getInsurer(data: { iplInsurerId: string }): Observable<insurerMaster>;
listInsurers(data: { page: number; limit: number }): Observable<{
  items: insurerMaster[];
  totalItems: number;
  currentPage: number;
  totalPages: number;
}>;
updateInsurer(data: { iplInsurerId: string } & UpdateInsurerDto): Observable<insurerMaster>;
deleteInsurer(data: { iplInsurerId: string }): Observable<{}>;

   BulkUpload(data: { entity: string; filename: string; file: Buffer }): Observable<{
    success: boolean;
    message: string;
    insertedCount: number;
  }>;



    createGeneralBank(data: CreateGeneralBankDto): Observable<GeneralBankInterface>;
  getGeneralBank(data: { iplBankId: string }): Observable<GeneralBankInterface>;
  listGeneralBank(data: { page: number; limit: number }): Observable<{
    items: GeneralBankInterface[];
    totalItems: number;
    currentPage: number;
    totalPages: number;
  }>;

  updateGeneralBank(data: { iplBankId: string } & UpdateGeneralBankDto): Observable<GeneralBankInterface>;
  deleteGeneralBank(data: { iplBankId: string }): Observable<{}>;



    createGeneralBank(data: CreateGeneralBankDto): Observable<GeneralBankInterface>;
  getGeneralBank(data: { iplBankId: string }): Observable<GeneralBankInterface>;
  listGeneralBank(data: { page: number; limit: number }): Observable<{
    items: GeneralBankInterface[];
    totalItems: number;
    currentPage: number;
    totalPages: number;
  }>;

  updateGeneralBank(data: { iplBankId: string } & UpdateGeneralBankDto): Observable<GeneralBankInterface>;
  deleteGeneralBank(data: { iplBankId: string }): Observable<{}>;


    createBranch(data: CreateBranchRequestDto): Observable<BranchWithAddress>;
getBranch(data: { iplBankBranchId: string }): Observable<BranchWithAddress>;
listBranches(data: { page: number; limit: number }): Observable<{
  items: BranchWithAddress[];
  totalItems: number;
  currentPage: number;
  totalPages: number;
}>;
updateBankBranch(data: { iplBankBranchId: string } & UpdateBranchWithAddressDto): Observable<BranchWithAddress>;
deleteBankBranch(data: { iplBankBranchId: string }): Observable<{}>;

}

@Injectable()
export class MasterManagementService implements OnModuleInit {
  private grpcService: IMasterManagementServiceGrpc;

  constructor(@Inject('MASTER_MANAGEMENT') private readonly client: ClientGrpc) { }

  onModuleInit() {
    this.grpcService = this.client.getService<IMasterManagementServiceGrpc>('MasterManagementService');
  }

  async createMake(dto: CreateMakeDto) {
    return await firstValueFrom(this.grpcService.createMake(dto));
  }

  async getMake(iplMakeId: string) {
    return await firstValueFrom(this.grpcService.getMake({ iplMakeId }));
  }

  async updateMake(dto: UpdateMakeDto & { iplMakeId: string }) {
    return await firstValueFrom(this.grpcService.updateMake(dto));
  }

  async listMakes() {
    const res = await firstValueFrom(this.grpcService.listMakes({}));
    return res.items;
  }

  async deleteMake(iplMakeId: string) {
    return await firstValueFrom(
      this.grpcService.deleteMake({ iplMakeId })
    );
  }

  async createModel(dto: CreateModelDto) {
    return await firstValueFrom(this.grpcService.createModel(dto));
  }

  async getModel(iplModelId: string) {
    return await firstValueFrom(this.grpcService.getModel({ iplModelId }));
  }

  async updateModel(dto: UpdateModelDto & { iplModelId: string }) {
    return await firstValueFrom(this.grpcService.updateModel(dto));
  }

  async listModels() {
    const res = await firstValueFrom(this.grpcService.listModels({}));
    return res.items;
  }

  async deleteModel(iplModelId: string) {
    return await firstValueFrom(this.grpcService.deleteModel({ iplModelId }));
  }

  async createVariant(dto: CreateVariantDto) {
    return await firstValueFrom(this.grpcService.createVariant(dto));
  }

  async getVariant(iplVariantId: string) {
    return await firstValueFrom(this.grpcService.getVariant({ iplVariantId }));
  }

  async updateVariant(dto: UpdateVariantDto & { iplVariantId: string }) {
    return await firstValueFrom(this.grpcService.updateVariant(dto));
  }

  async listVariants() {
    const res = await firstValueFrom(this.grpcService.listVariants({}));
    return res.items;
  }

  async deleteVariant(iplVariantId: string) {
    return await firstValueFrom(this.grpcService.deleteVariant({ iplVariantId }));
  }

  async parseVehicle(query: string, top_k = 1): Promise<ParseVehicleResponseDto> {
    const mmvs = await firstValueFrom(this.grpcService.parseVehicle({ query, top_k }));

    return mmvs;
  }

  async createBodyStyle(dto: CreateBodyStyleDto) {
    return await firstValueFrom(this.grpcService.createBodyStyle(dto));
  }

  async getBodyStyle(iplBodyStyleId: string) {
    return await firstValueFrom(this.grpcService.getBodyStyle({ iplBodyStyleId }));
  }

  async updateBodyStyle(dto: UpdateBodyStyleDto & { iplBodyStyleId: string }) {
    return await firstValueFrom(this.grpcService.updateBodyStyle(dto));
  }


  async listBodyStyles(pagination: { page: number; limit: number }) {
    const res = await firstValueFrom(
      this.grpcService.listBodyStyles({ page: pagination.page, limit: pagination.limit })
    );
    console.log('resssssssss', res)

    return {
      items: res.items || [],
      total: res.totalItems || 0,
      currentPage: res.currentPage || pagination.page,
      totalPages: res.totalPages || 1,
    };
  }


  async deleteBodyStyle(iplBodyStyleId: string) {
    return await firstValueFrom(this.grpcService.deleteBodyStyle({ iplBodyStyleId }));
  }



  async createBodyType(dto: CreateBodyTypeDto) {
    return await firstValueFrom(this.grpcService.createBodyType(dto));
  }

  async getBodyType(iplBodyTypeId: string) {
    return await firstValueFrom(this.grpcService.getBodyType({ iplBodyTypeId }));
  }

  async updateBodyType(dto: UpdateBodyTypeDto & { iplBodyTypeId: string }) {
    return await firstValueFrom(this.grpcService.updateBodyType(dto));
  }


  async listBodyType(pagination: { page: number; limit: number }) {
    const res = await firstValueFrom(
      this.grpcService.listBodyStyles({ page: pagination.page, limit: pagination.limit })
    );    
    return {
      items: res.items || [],
      total: res.totalItems || 0,
      currentPage: res.currentPage || pagination.page,
      totalPages: res.totalPages || 1,
    };
  }
  async deleteBodyType(iplBodyTypeId: string) {
    return await firstValueFrom(this.grpcService.deleteBodyType({ iplBodyTypeId }));
  }

//-----------------insurer-Master--------------------------------------------------

    async createInsurerMaster(dto:CreateInsurerDto) {
    return await firstValueFrom(this.grpcService.createInsurer(dto));
  }

    async getInsurerMaster(iplInsurerId: string) {
    return await firstValueFrom(this.grpcService.getInsurer({ iplInsurerId }));
  }

  async updateInsurerMaster(dto: UpdateInsurerDto & { iplInsurerId: string }) {
    return await firstValueFrom(this.grpcService.updateInsurer(dto));
  }

    async listInsurerMaster(pagination: { page: number; limit: number }) {
    const res = await firstValueFrom(
      this.grpcService.listInsurers({ page: pagination.page, limit: pagination.limit })
    );

    return {
      items: res.items,
      total: res.totalItems || res.items?.length,
      currentPage: res.currentPage || pagination.page,
      totalPages: res.totalPages || 1,
    };
  }
  async deleteInsurerMaster(iplInsurerId: string) {
    return await firstValueFrom(this.grpcService.deleteInsurer({ iplInsurerId }));
  }


  async bulkUpload(entity: string, file: Express.Multer.File) {
  const request = {
    entity,
    filename: file.originalname,
     file: Buffer.from(file.buffer)
  };

  return await firstValueFrom(this.grpcService.BulkUpload(request));
}

//---------------------------------------General Bank --------------------------------

async createGeneralBank(dto: CreateGeneralBankDto) {
    return await firstValueFrom(this.grpcService.createGeneralBank(dto));
  }

  async getGeneralBank(iplBankId: string) {
    return await firstValueFrom(this.grpcService.getGeneralBank({ iplBankId }));
  }

  async updateGeneralBank(dto: UpdateGeneralBankDto & { iplBankId: string }) {
    return await firstValueFrom(this.grpcService.updateGeneralBank(dto));
  }


  async listGeneralBank(pagination: { page: number; limit: number }) {
    const res = await firstValueFrom(
      this.grpcService.listGeneralBank({ page: pagination.page, limit: pagination.limit })
    );

    return {
      items: res.items,
      total: res.totalItems || res.items?.length,
      currentPage: res.currentPage || pagination.page,
      totalPages: res.totalPages || 1,
    };
  }
  async deleteGeneralBank(iplBankId: string) {
    return await firstValueFrom(this.grpcService.deleteGeneralBank({ iplBankId }));
  }

  //------------------------ Branch + Address ------------------------------------------------

async createBranch(dto: CreateBranchWithAddressDto) {
  const grpcRequest: CreateBranchRequestDto = { branchWithAddress: dto };
  return await firstValueFrom(this.grpcService.createBranch(grpcRequest));
}


  async getBranch(iplBankBranchId: string) {
    return await firstValueFrom(this.grpcService.getBranch({ iplBankBranchId }));
  }

  async updateBranch(dto: UpdateBranchWithAddressDto & { iplBankBranchId: string }) {
    return await firstValueFrom(this.grpcService.updateBankBranch(dto));
  }

  async listBranches(pagination: { page: number; limit: number }) {
    const res = await firstValueFrom(this.grpcService.listBranches({ page: pagination.page, limit: pagination.limit }));
    return {
      items: res.items || [],
      total: res.totalItems || 0,
      currentPage: res.currentPage || pagination.page,
      totalPages: res.totalPages || 1,
    };
  }

  async deleteBranch(iplBankBranchId: string) {
    return await firstValueFrom(this.grpcService.deleteBankBranch({ iplBankBranchId }));
  }
  

 

   
}