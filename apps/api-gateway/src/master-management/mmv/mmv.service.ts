import { Inject, Injectable } from '@nestjs/common';
import { Observable, firstValueFrom } from "rxjs";
import type { ClientGrpc } from "@nestjs/microservices";
import { CreateMakeDto, MakeResponseDto, UpdateMakeDto } from "./dtos/motor-make.dto";
import { CreateModelDto, UpdateModelDto } from "./dtos/motor-model.dto";
import { CreateVariantDto, ListVariantsDto, UpdateVariantDto } from "./dtos/motor-variant.dto";
import { ParseVehicleResponseDto } from "./dtos/motor-mmv.dto";
import { Listmakes, MakeResponse, VehicleMake } from './interfaces/motor-make.interface';
import { VehicleModel } from './interfaces/motor-model.interface';
import { VehicleVariant } from './interfaces/motor-variant.interface';
import { DeleteDto } from '@app/shared/dtos/pagination.dto';
import { FileUploadService } from '@app/shared/uploads/file-upload/file-upload.service';

interface IMMVServiceGrpc {
      CreateMake(data: CreateMakeDto): Observable<VehicleMake>;
      getMake(data: { id: string }): Observable<VehicleMake>;
      listMakes(data: { page: number; limit: number }): Observable<{
           items: Listmakes[];
              total: number;
              currentPage: number;
              page: number;}>;
      updateMake(data: { id: string } & UpdateMakeDto): Observable<VehicleMake>;
      deleteMake(data: { ids: string[] }): Observable<{}>;
    
      createModel(data: CreateModelDto): Observable<VehicleModel>;
      getModel(data: { id: string }): Observable<VehicleModel>;
      listModels(data: { page: number; limit: number }): Observable<{
           items: Listmakes[];
              total: number;
              currentPage: number;
              page: number;}>;
      updateModel(data: { id: string } & UpdateModelDto): Observable<VehicleModel>;
      deleteModel(data: { ids: string[]  }): Observable<{}>;
    
      createVariant(data: CreateVariantDto): Observable<VehicleVariant>;
      getVariant(data: { iplVariantId: string }): Observable<VehicleVariant>;
      listVariants(data: { page: number; limit: number }): Observable<{
           items: Listmakes[];
              total: number;
              currentPage: number;
              page: number;}>;
      updateVariant(data: { id: string } & UpdateVariantDto): Observable<VehicleVariant>;
      deleteVariant(data: { ids: string[] }): Observable<{}>;
    
      parseVehicle(data: { query: string; top_k?: number }): Observable<ParseVehicleResponseDto>;
}

@Injectable()
export class MmvService {
  private grpcService: IMMVServiceGrpc;
  constructor(
    @Inject("MASTER_MANAGEMENT") private readonly client: ClientGrpc,
     private readonly fileUploadService: FileUploadService,
  ) {}

  onModuleInit() {
    this.grpcService = this.client.getService<IMMVServiceGrpc>(
      "MasterManagementService"
    );
  }

async createMake(dto: CreateMakeDto, file?: Express.Multer.File): Promise<MakeResponseDto> {
  try {
    let uploadedLogoUrl: string | null = null;

    if (file) {
      const uploadResult = await this.fileUploadService.uploadFile(file);
      uploadedLogoUrl = uploadResult.url;
    }

    const payload = { ...dto, logo: uploadedLogoUrl };

    // gRPC returns VehicleMake
    const make = await firstValueFrom(
      this.grpcService.CreateMake(payload)
    ) as VehicleMake;

    if (!make) throw new Error('GRPC service returned undefined');

    // ✅ convert and map to MakeResponseDto
    const response: MakeResponseDto = {
      id: make.id,
      name: make.name,
      logo: make.logo,
      isActive: make.isActive,
      createdAt: make.createdAt,
      updatedAt:  make.updatedAt,
    };

    return response;
  } catch (error) {
    console.error('Error creating make:', error);
    throw error;
  }
}

  async getMake(id: string) {
    return await firstValueFrom(this.grpcService.getMake({ id }));
  }

  async updateMake(dto: UpdateMakeDto & { id: string }) {
    return await firstValueFrom(this.grpcService.updateMake(dto));
  }

 async listMakes(pagination: Listmakes) {
     const { page, limit, filters = {}, sortBy = "createdAt", sortOrder = "desc", searchTerm, dropdown = false } = pagination;
 
     const grpcPayload = { page, limit, sortBy, sortOrder, searchTerm, dropdown, ...filters };
 
     const res = await firstValueFrom(this.grpcService.listMakes(grpcPayload));
 
     const total = res.total ?? 0;
 
     return {
       items: res.items || [],
       total,
       page: res.page ?? page,
       limit,
       totalPages: limit > 0 ? Math.ceil(total / limit) : 1,
     };
   }
 



  async deleteMake(dto:DeleteDto) {
    return await firstValueFrom(this.grpcService.deleteMake({ ids: dto.ids}));
  }

  async createModel(dto: CreateModelDto) {
    return await firstValueFrom(this.grpcService.createModel(dto));
  }

  async getModel(id: string) {
    return await firstValueFrom(this.grpcService.getModel({ id }));
  }

  async updateModel(dto: UpdateModelDto & { id: string }) {
    return await firstValueFrom(this.grpcService.updateModel(dto));
  }

 async listModels(pagination: Listmakes) {
  const {
    page ,
    limit ,
    filters = {},
    sortBy = "createdAt",
    sortOrder = "desc",
    searchTerm,
    dropdown = false,
  } = pagination;

  const grpcPayload = { 
    page, 
    limit, 
    sortBy, 
    sortOrder, 
    searchTerm, 
    dropdown, 
    ...filters 
  };

  const res = await firstValueFrom(this.grpcService.listModels(grpcPayload));

  const total = res.total ?? 0;

  return {
    items: res.items || [],
    total,
    page: res.page ?? page,
    limit,
    totalPages: limit > 0 ? Math.ceil(total / limit) : 1,
  };
}


  async deleteModel(dto:DeleteDto) {
    return await firstValueFrom(this.grpcService.deleteModel({ ids:dto.ids }));
  }

  async createVariant(dto: CreateVariantDto) {
    return await firstValueFrom(this.grpcService.createVariant(dto));
  }

  async getVariant(iplVariantId: string) {
    return await firstValueFrom(this.grpcService.getVariant({ iplVariantId }));
  }

  async updateVariant(dto: UpdateVariantDto & { id: string }) {
    return await firstValueFrom(this.grpcService.updateVariant(dto));
  }

  async listVariants(query: ListVariantsDto) {
  const {
    page = 1,
    limit = 10,
    isActive,
    motorModelId,
    motorCategoryId,
    fuelTypeId,
    sortBy = 'createdAt',
    sortOrder = 'desc',
    searchTerm,
    dropdown = false,
  } = query;
  // Build filters object dynamically
  const filters: Record<string, any> = {};
  if (isActive !== undefined) filters.isActive = isActive;
  if (motorModelId) filters.motorModelId = motorModelId;
  if (motorCategoryId) filters.motorCategoryId = motorCategoryId;
  if (fuelTypeId) filters.fuelTypeId = fuelTypeId;

  const grpcPayload = {
    page,
    limit,
    sortBy,
    sortOrder,
    searchTerm,
    dropdown,
    ...filters,
  };
  // Fetch from gRPC
  const res = await firstValueFrom(
    this.grpcService.listVariants(grpcPayload)
  );

  const total = res.total ?? 0;

  return {
     items: res.items || [],
    total,
    page: res.page ?? page,
    limit,
    totalPages: limit > 0 ? Math.ceil(total / limit) : 1,
  };
}




  async deleteVariant(dto:DeleteDto) {
    return await firstValueFrom(
      this.grpcService.deleteVariant({ ids:dto.ids })
    );
  }

  async parseVehicle(
    query: string,
    top_k = 1
  ): Promise<ParseVehicleResponseDto> {
    const mmvs = await firstValueFrom(
      this.grpcService.parseVehicle({ query, top_k })
    );

    return mmvs;
  }
}
