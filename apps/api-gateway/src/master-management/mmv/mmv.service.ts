import { Inject, Injectable, Logger } from '@nestjs/common';
import { Observable, firstValueFrom } from "rxjs";
import { RpcException, type ClientGrpc } from "@nestjs/microservices";
import { CreateMakeDto, MakeResponseDto, UpdateMakeDto } from "./dtos/motor-make.dto";
import { CreateModelDto, UpdateModelDto } from "./dtos/motor-model.dto";
import { CreateVariantDto, ListVariantsDto, UpdateVariantDto } from "./dtos/motor-variant.dto";
import { ParseVehicleResponseDto } from "./dtos/motor-mmv.dto";
import { Listmakes, MakeResponse, VehicleMake } from './interfaces/motor-make.interface';
import { VehicleModel } from './interfaces/motor-model.interface';
import { VehicleVariant } from './interfaces/motor-variant.interface';
import { DeleteDto } from '@app/shared/dtos/pagination.dto';
import { FileUploadService } from '@app/shared/uploads/file-upload/file-upload.service';
import { FileUploadResult } from '@app/shared/interfaces/file-upload.interface';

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
    private readonly logger = new Logger(MmvService.name);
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
  let uploadResult: FileUploadResult | null = null; // ✅ Declare OUTSIDE try-catch

  try {
    if (file) {
      this.logger.log(`Uploading logo for make: ${dto.name}`);
      
      uploadResult = await this.fileUploadService.uploadFile(
        file,
        'master-management',       
        'make',        
         true,         
      );

      this.logger.log(`Logo uploaded successfully: ${uploadResult.url}`);
    }

    const payload: CreateMakeDto = {
      ...dto,
      logo: uploadResult?.url || null,
    };

    this.logger.log(`Creating make via gRPC: ${dto.name}`);
    
    const make = await firstValueFrom(
      this.grpcService.CreateMake(payload),
    ) as VehicleMake;

    if (!make) {
      throw new RpcException('GRPC service returned undefined');
    }

    const response: MakeResponseDto = {
      id: make.id,
      name: make.name,
      logo: make.logo,
      isActive: make.isActive,
      createdAt: make.createdAt,
      updatedAt: make.updatedAt,
    };

    this.logger.log(`Make created successfully: ${make.id}`);
    return response;

  } catch (error) {
    this.logger.error(`Error creating make: ${error.message}`, error.stack);

    if (uploadResult?.key) { 
      this.logger.warn(`Rolling back file upload: ${uploadResult.key}`);
      try {
        await this.fileUploadService.deleteFile(uploadResult.key);
        this.logger.log('File rollback successful');
      } catch (deleteError) {
        this.logger.error(
          `Failed to delete uploaded file during rollback: ${deleteError.message}`,
        );
      }
    }

    throw error;
  }
}

  async getMake(id: string) {
    return await firstValueFrom(this.grpcService.getMake({ id }));
  }

  async updateMake(
    id: string,
    dto: UpdateMakeDto,
    file?: Express.Multer.File
  ): Promise<MakeResponseDto> {
    let uploadResult: FileUploadResult | null = null;
    let oldLogoKey: string | null = null;

    try {
      this.logger.log(`Fetching existing make: ${id}`);
      
      const existingMake = await firstValueFrom(
        this.grpcService.getMake({ id })
      ) as VehicleMake;

      if (!existingMake) {
        throw new RpcException({
          message: 'Make not found',
        });
      }

      if (file) {
        this.logger.log(`Uploading new logo for make: ${id}`);

        // Extract old logo key for deletion later
        if (existingMake.logo) {
          oldLogoKey = this.extractLogoKey(existingMake.logo);
        }

        uploadResult = await this.fileUploadService.uploadFile(
          file,
          'makes',
          'logos',
          true,
        );

        this.logger.log(`New logo uploaded successfully: ${uploadResult.url}`);
      }

      // Step 3: Prepare update payload
      const payload = {
        id,
        ...dto,
        logo: uploadResult?.url || dto.logo || existingMake.logo,
      };

      // Step 4: Update make via gRPC
      this.logger.log(`Updating make via gRPC: ${id}`);

      const updatedMake = await firstValueFrom(
        this.grpcService.updateMake(payload)
      ) as VehicleMake;

      if (!updatedMake) {
        throw new Error('GRPC service returned undefined');
      }

      // Step 5: Delete old logo after successful update
      if (oldLogoKey && uploadResult) {
        this.logger.log(`Deleting old logo: ${oldLogoKey}`);
        await this.fileUploadService.deleteFile(oldLogoKey).catch((error) => {
          this.logger.warn(`Failed to delete old logo: ${error.message}`);
        });
      }

      // Step 6: Return mapped response
      const response: MakeResponseDto = {
        id: updatedMake.id,
        name: updatedMake.name,
        logo: updatedMake.logo,
        isActive: updatedMake.isActive,
        createdAt: updatedMake.createdAt,
        updatedAt: updatedMake.updatedAt,
      };

      this.logger.log(`Make updated successfully: ${updatedMake.id}`);
      return response;

    } catch (error) {
      this.logger.error(`Error updating make: ${error.message}`, error.stack);

      // Rollback: Delete newly uploaded file if update failed
      if (uploadResult?.key) {
        this.logger.warn(`Rolling back new file upload: ${uploadResult.key}`);
        try {
          await this.fileUploadService.deleteFile(uploadResult.key);
          this.logger.log('File rollback successful');
        } catch (deleteError) {
          this.logger.error(
            `Failed to delete uploaded file during rollback: ${deleteError.message}`
          );
        }
      }

      throw error;
    }
  }

  // Helper method to extract logo key from URL
  private extractLogoKey(logoUrl: string): string {
    if (logoUrl.startsWith('http://') || logoUrl.startsWith('https://')) {
      const url = new URL(logoUrl);
      return url.pathname.replace(/^\//, '');
    } else if (logoUrl.startsWith('/uploads/')) {
      return logoUrl.replace('/uploads/', '');
    }
    return logoUrl;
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


