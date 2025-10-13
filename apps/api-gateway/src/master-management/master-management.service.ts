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
import { CreateInsurerDto, UpdateInsurerDto } from './dtos/insurer-master.dto';
import { insurerMaster } from './interfaces/insurer-master.interface';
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
  
  createInsurer(data: CreateInsurerDto): Observable<insurerMaster>;
  GetInsurer(data: { id: string }): Observable<insurerMaster>;
  GetInsurerByIplId(data: { iplInsurerId: string }): Observable<insurerMaster>;

  listInsurers(data: { page: number; limit: number }): Observable<{
    items: insurerMaster[];
    totalItems: number;
    currentPage: number;
    totalPages: number;
  }>;
  updateInsurer(data: { id: string } & UpdateInsurerDto): Observable<insurerMaster>;
  deleteInsurer(data: { id: string }): Observable<{}>;

  BulkUpload(data: { entity: string; filename: string; file: Buffer }): Observable<{
    success: boolean;
    message: string;
    insertedCount: number;
  }>;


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


  //-----------------insurer-Master--------------------------------------------------

  async createInsurerMaster(dto: CreateInsurerDto) {
    return await firstValueFrom(this.grpcService.createInsurer(dto));
  }

  async getInsurerMaster(id: string) {    
    return await firstValueFrom(this.grpcService.GetInsurer({ id }));
  }
async getInsurerByIplId(iplInsurerId: string) {
    return await firstValueFrom(this.grpcService.GetInsurerByIplId({ iplInsurerId }));
  }
  async updateInsurerMaster(dto: UpdateInsurerDto & { id: string }) {
    return await firstValueFrom(this.grpcService.updateInsurer(dto));
  }

  async listInsurerMaster(pagination: any) {
     const filtersMap: Record<string, string> = {};
    if (pagination.searchTerm) filtersMap.searchTerm = pagination.searchTerm;
  if (pagination.sortBy) filtersMap.sortBy = pagination.sortBy;
  if (pagination.sortOrder) filtersMap.sortOrder = pagination.sortOrder;
  if (pagination.active !== undefined) filtersMap.active = String(pagination.active);
  if (pagination.deleted !== undefined) filtersMap.deleted = String(pagination.deleted);
  if (pagination.iplIntegrated) filtersMap.iplIntegrated = pagination.iplIntegrated;
  if (pagination.dropdown !== undefined) filtersMap.dropdown = String(pagination.dropdown);
  if (pagination.createdBy) filtersMap.createdBy = pagination.createdBy;
  if (pagination.updatedBy) filtersMap.updatedBy = pagination.updatedBy;
   
  const grpcPayload = {
    page: pagination.page || 1,
    limit: pagination.limit || 10,
    filters: filtersMap,
  };

    const res = await firstValueFrom(
      this.grpcService.listInsurers(grpcPayload)
    );

    return {
      items: res.items,
      total: res.totalItems || res.items?.length,
      currentPage: res.currentPage || pagination.page,
      totalPages: res.totalPages || 1,
    };
  }
  async deleteInsurerMaster(id: string) {
    return await firstValueFrom(this.grpcService.deleteInsurer({ id }));
  }

  async bulkUpload(entity: string, file: Express.Multer.File) {
    const request = {
      entity,
      filename: file.originalname,
      file: Buffer.from(file.buffer)
    };

    return await firstValueFrom(this.grpcService.BulkUpload(request));
  }
}