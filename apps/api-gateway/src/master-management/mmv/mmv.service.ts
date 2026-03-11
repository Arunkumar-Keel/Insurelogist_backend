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
import { ResponseFactory } from '@app/shared';

interface IMMVServiceGrpc {
      CreateMake(data: CreateMakeDto,meta?: Record<string, any>): Observable<VehicleMake>;
      getMake(data: { id: string,meta?: Record<string, any> }): Observable<VehicleMake>;
      listMakes(data: { page: number; limit: number }): Observable<{
           items: Listmakes[];
              total: number;
              currentPage: number;
              page: number;}>;
      updateMake(data: { id: string ,meta?: Record<string, any>} & UpdateMakeDto): Observable<VehicleMake>;
      deleteMake(data: { ids: string[],meta?: Record<string, any> }): Observable<{}>;
    
      createModel(data: CreateModelDto,meta?: Record<string, any>): Observable<VehicleModel>;
      getModel(data: { id: string,meta?: Record<string, any> }): Observable<VehicleModel>;
      listModels(data: { page: number; limit: number }): Observable<{
           items: Listmakes[];
              total: number;
              currentPage: number;
              page: number;}>;
      updateModel(data: { id: string ,meta?: Record<string, any>} & UpdateModelDto): Observable<VehicleModel>;
      deleteModel(data: { ids: string[] ,meta?: Record<string, any> }): Observable<{}>;
    
      createVariant(data: CreateVariantDto,meta?: Record<string, any>): Observable<VehicleVariant>;
      getVariant(data: { id: string,meta?: Record<string, any> }): Observable<VehicleVariant>;
      listVariants(data: { page: number; limit: number }): Observable<{
           items: Listmakes[];
              total: number;
              currentPage: number;
              page: number;}>;
      updateVariant(data: { id: string,meta?: Record<string, any> } & UpdateVariantDto): Observable<VehicleVariant>;
      deleteVariant(data: { ids: string[],meta?: Record<string, any> }): Observable<{}>;
    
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

 async createMake(
    dto: CreateMakeDto,
    file?: Express.Multer.File,
    meta?: Record<string, any>
  ): Promise<MakeResponseDto> {
    let uploadedFilename: string | undefined = undefined;

    try {
      // ✅ Step 1: Upload file if provided
      if (file) {
        this.logger.log(`Uploading logo for make: ${dto.name}`);

        const uploadResult = await this.fileUploadService.uploadFile(
          file,
          'UPLOAD_PATH_MAKES',
          true,
        );

        uploadedFilename = uploadResult.filename;
        this.logger.log(`Logo uploaded: ${uploadedFilename}`);
      }

      const payload= {
        ...dto,
        logo: uploadedFilename,
        meta
      };

      this.logger.log(`Creating make via gRPC: ${dto.name}`);

      const make = await firstValueFrom(
        this.grpcService.CreateMake(payload)
      ) as VehicleMake;

      if (!make) {
        throw new RpcException('GRPC service returned undefined');
      }

      const response: MakeResponseDto = {
        id: make.id,
        name: make.name,
        logo: make.logo 
          ? this.fileUploadService.buildFileUrl('UPLOAD_PATH_MAKES', make.logo) ?? undefined
          : undefined,
        motorCategoryId: make.motorCategoryId,
        isActive: make.isActive,
        createdAt: make.createdAt,
        updatedAt: make.updatedAt,
      };

      this.logger.log(`Make created successfully: ${make.id}`);
      return response;

    } catch (error) {
      this.logger.error(`Error creating make: ${error.message}`, error.stack);

      if (uploadedFilename) {
        this.logger.warn(`Rolling back file upload: ${uploadedFilename}`);
        try {
          await this.fileUploadService.deleteFile('UPLOAD_PATH_MAKES', uploadedFilename);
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

  /**
   * Get a single make by ID
   */
  async getMake(id: string,meta?: Record<string, any>): Promise<MakeResponseDto> {
    
    const make = await firstValueFrom(
      this.grpcService.getMake({ id,meta })
    ) as VehicleMake;

    if (!make) {
      throw new RpcException('Make not found');
    }

    return {
      id: make.id,
      name: make.name,
      logo: make.logo
        ? (this.fileUploadService.buildFileUrl(
            "UPLOAD_PATH_MAKES",
            make.logo,
          ) ?? undefined)
        : undefined,
      motorCategoryId: make.motorCategoryId,
      isActive: make.isActive,
      createdAt: make.createdAt,
      updatedAt: make.updatedAt,
      motorCategory: make.motorCategory
        ? {
            id: make.motorCategory.id,
            keyName: make.motorCategory.keyName,
          }
        : undefined,
    };
  }

  /**
   * Update an existing make with optional logo
   */
async updateMake(
  id: string,
  dto: UpdateMakeDto,
  file?: Express.Multer.File,
  meta?: any
): Promise<MakeResponseDto> {
  let uploadedFilename: string | undefined = undefined;
  let oldLogoFilename: string | undefined = undefined;
  let shouldDeleteOldLogo = false; // Flag to control old logo deletion

  try {
    this.logger.log(`Fetching existing make: ${id}`);

    const existingMake = await firstValueFrom(
      this.grpcService.getMake({ id })
    ) as VehicleMake;

    if (!existingMake) {
      ResponseFactory.notFound('Make not found');
    }

    //  Step 1: Upload new file if provided (but keep old logo reference)
    if (file) {
      this.logger.log(`Uploading new logo for make: ${id}`);

      // Store old filename (DON'T delete yet!)
      oldLogoFilename = existingMake.logo;

      const uploadResult = await this.fileUploadService.uploadFile(
        file,
        'UPLOAD_PATH_MAKES', //  Use correct env key
        true,
      );
      uploadedFilename = uploadResult.filename;

      this.logger.log(`New logo uploaded: ${uploadedFilename}`);
    }

    // ✅ Step 2: Prepare update payload
    const payload = {
      id,
      ...dto,
      logo: uploadedFilename || dto.logo || existingMake.logo,
      meta
    };
    this.logger.log(`Updating make via gRPC: ${id}`);

    const updatedMake = await firstValueFrom(
      this.grpcService.updateMake(payload)
    ) as VehicleMake;

    if (!updatedMake) {
      throw new RpcException('GRPC service returned undefined');
    }

    if (oldLogoFilename && uploadedFilename && oldLogoFilename !== uploadedFilename) {
      shouldDeleteOldLogo = true;
      this.logger.log(`Deleting old logo: ${oldLogoFilename}`);
      
      await this.fileUploadService
        .deleteFile('PATH_MAKE', oldLogoFilename)
        .catch((error) => {
          this.logger.warn(`Failed to delete old logo: ${error.message}`);
          // Don't fail the request if old file deletion fails
        });
    }

    // ✅ Step 5: Build response
    const response: MakeResponseDto = {
      id: updatedMake.id,
      name: updatedMake.name,
      logo: updatedMake.logo
        ? (this.fileUploadService.buildFileUrl(
            "UPLOAD_PATH_MAKES",
            updatedMake.logo,
          ) ?? undefined)
        : undefined,
      motorCategoryId: updatedMake.motorCategoryId,
      isActive: updatedMake.isActive,
      createdAt: updatedMake.createdAt,
      updatedAt: updatedMake.updatedAt,
      motorCategory: updatedMake.motorCategory
        ? {
            id: updatedMake.motorCategory.id,
            keyName: updatedMake.motorCategory.keyName,
          }
        : undefined,
    };

    this.logger.log(`Make updated successfully: ${updatedMake.id}`);
    return response;

  } catch (error) {
    this.logger.error(`Error updating make: ${error.message}`, error.stack);

    // ✅ ROLLBACK STRATEGY:
    // 1. Delete NEW uploaded file (if any)
    // 2. Keep OLD logo file (it's still referenced in DB since update failed)
    
    if (uploadedFilename) {
      this.logger.warn(`Rolling back: Deleting new file upload: ${uploadedFilename}`);
      try {
        await this.fileUploadService.deleteFile('UPLOAD_PATH_MAKES', uploadedFilename);
        this.logger.log('New file rollback successful');
      } catch (deleteError) {
        this.logger.error(
          `Failed to delete new file during rollback: ${deleteError.message}`
        );
      }
    }

    // ✅ Old logo remains untouched - still valid in DB
    if (oldLogoFilename && !shouldDeleteOldLogo) {
      this.logger.log(`Old logo preserved: ${oldLogoFilename}`);
    }

    throw error;
  }
}
  /**
   * List makes with pagination and filters
   */
  async listMakes(pagination: Listmakes){
    const {
      page = 1,
      limit = 10,
      filters = {},
      sortBy = 'createdAt',
      sortOrder = 'desc',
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

    console.log("Listing makes with payload:", grpcPayload);
    const res = await firstValueFrom(
      this.grpcService.listMakes(grpcPayload)
    );

    const total = res.total ?? 0;

    const itemsWithUrls: MakeResponseDto[] = (res.items || []).map(
      (item: any) => ({
        id: item.id,
        name: item.name,
        logo: item.logo
          ? (this.fileUploadService.buildFileUrl(
              "UPLOAD_PATH_MAKES",
              item.logo,
            ) ?? undefined)
          : undefined,
        motorCategoryId: item.motorCategoryId,
        isActive: item.isActive,
        createdAt: item.createdAt,
        updatedAt: item.updatedAt,
        motorCategory: item.motorCategory
          ? {
              id: item.motorCategory.id,
              keyName: item.motorCategory.keyName,
            }
          : undefined,
      }),
    );

    return {
      items: itemsWithUrls,
      total,
      page: res.page ?? page,
      limit,
      totalPages: limit > 0 ? Math.ceil(total / limit) : 1,
    };
  }

  /**
   * Delete one or more makes
   */
  async deleteMake(dto: DeleteDto,meta?: Record<string, any>): Promise<any> {
    // ✅ Fetch makes to delete their logos
    for (const id of dto.ids) {
      try {
        const make = await firstValueFrom(
          this.grpcService.getMake({ id,meta })
        ) as VehicleMake;

        if (make?.logo) {
          this.logger.log(`Deleting logo for make ${id}: ${make.logo}`);
          await this.fileUploadService.deleteFile('UPLOAD_PATH_MAKES', make.logo).catch((error) => {
            this.logger.warn(`Failed to delete logo: ${error.message}`);
          });
        }
      } catch (error) {
        this.logger.warn(`Could not fetch make ${id} for logo deletion: ${error.message}`);
      }
    }

    return await firstValueFrom(
      this.grpcService.deleteMake({ ids: dto.ids,meta })
    );
  }


  async createModel(dto: CreateModelDto,meta?: Record<string, any>) {
     const payload = { ...dto, meta };  
    return await firstValueFrom(this.grpcService.createModel(payload));
  }

  async getModel(id: string,meta?: Record<string, any>) {
    return await firstValueFrom(this.grpcService.getModel({ id ,meta}));
  }

  async updateModel(dto: UpdateModelDto & { id: string },meta?: any) {
    return await firstValueFrom(this.grpcService.updateModel({ ...dto, meta }));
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


  async deleteModel(dto:DeleteDto,meta?: Record<string, any>) {
    return await firstValueFrom(this.grpcService.deleteModel({ ids:dto.ids,meta }));
  }

  async createVariant(dto: CreateVariantDto,meta?: Record<string, any>) {
      const payload = { ...dto, meta };  
    return await firstValueFrom(this.grpcService.createVariant(payload));
  }

  async getVariant(id: string,meta?: Record<string, any>) {
    return await firstValueFrom(this.grpcService.getVariant({ id,meta }));
  }

  async updateVariant(dto: UpdateVariantDto  & { id: string },meta?: any ) {
    return await firstValueFrom(this.grpcService.updateVariant({ ...dto, meta }));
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




  async deleteVariant(dto:DeleteDto,meta?: Record<string, any>) {
    return await firstValueFrom(
      this.grpcService.deleteVariant({ ids:dto.ids,meta })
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


