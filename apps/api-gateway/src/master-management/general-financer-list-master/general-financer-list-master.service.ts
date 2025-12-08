import { Inject, Injectable } from '@nestjs/common';
import { firstValueFrom, Observable } from 'rxjs';
import { Logger } from '@nestjs/common';
import { RpcException, type ClientGrpc } from '@nestjs/microservices';
import { CreateGeneralFinancerListDto, SearchGeneralFinancerListDto, UpdateGeneralFinancerListDto } from './dto/general-financer-list-master.dto';
import { GeneralFinancerList } from './interface/general-financer-list-master.interface';
import { DeleteDto } from '@app/shared/dtos/pagination.dto';
import { FileUploadService } from '@app/shared/uploads/file-upload/file-upload.service';
import { ResponseFactory } from '@app/shared';

interface GeneralFinancerListGrpc {
  CreateGeneralFinancerListMaster(data: CreateGeneralFinancerListDto, meta?: Record<string, any>): Observable<GeneralFinancerList>;
  GetGeneralFinancerListMaster(data: { id: string, meta?: Record<string, any> }): Observable<GeneralFinancerList>;
  ListGeneralFinancerListMaster(data: { page: number; limit: number; filters: Record<string, string> }): Observable<{
    items: GeneralFinancerList[];
    totalItems: number;
    currentPage: number;
    totalPages: number;
  }>;
  updateGeneralFinancerListMaster(data: { id: string, meta?: Record<string, any> } & UpdateGeneralFinancerListDto): Observable<GeneralFinancerList>;
  deleteGeneralFinancerListMaster(data: { ids: string[], meta?: Record<string, any> }): Observable<{}>;
  SearchGeneralFinancerListMaster(data: SearchGeneralFinancerListDto): Observable<{ items: SearchGeneralFinancerListDto[]; total: number }>;
}

export interface FinancerResponseDto {
  id: string;
  name: string;
  logo?: string;
  sortOrder: number;
  isActive: boolean;
  isDeleted?: boolean;
  createdAt: Date;
  updatedAt: Date;
}

@Injectable()
export class GeneralFinancerListMasterService {
  private readonly logger = new Logger(GeneralFinancerListMasterService.name);
  private grpcService: GeneralFinancerListGrpc;

  constructor(
    @Inject('MASTER_MANAGEMENT') private readonly client: ClientGrpc,
    private readonly fileUploadService: FileUploadService,
  ) { }

  onModuleInit() {
    this.grpcService = this.client.getService<GeneralFinancerListGrpc>('MasterManagementService');
  }

  /**
   * Create a new financer with optional logo
   */
async CreateGeneralFinancerListMaster(
  dto: CreateGeneralFinancerListDto,
  file?: Express.Multer.File,
  meta?: Record<string, any>
): Promise<FinancerResponseDto> {
  let uploadedFilename: string | undefined = undefined;

  try {
    if (file) {
      this.logger.log(`Uploading logo for financer: ${dto.name}`);

      const uploadResult = await this.fileUploadService.uploadFile(
        file,
        'UPLOAD_PATH_GENERAL_FINANCER', 
        true,
      );

      uploadedFilename = uploadResult.filename;
      this.logger.log(`Logo uploaded: ${uploadedFilename}`);
    }
    const payload: any = {
      ...dto,
      meta,
      logo: uploadedFilename,
    };

    this.logger.log(`Creating financer via gRPC: ${dto.name}`);

    const financer = await firstValueFrom(
      this.grpcService.CreateGeneralFinancerListMaster(payload)
    ) as GeneralFinancerList;

    if (!financer) {
      throw new RpcException('GRPC service returned undefined');
    }

    // ✅ Step 4: Build response
    const response: FinancerResponseDto = {
      id: financer.id,
      name: financer.name,
      logo: financer.logo
        ? this.fileUploadService.buildFileUrl('PATH_GENERAL_FINANCER', financer.logo) ?? undefined
        : undefined,
      sortOrder: financer.sortOrder,
      isActive: financer.isActive as boolean,
      createdAt: financer.createdAt as Date,
      updatedAt: financer.updatedAt as Date,
    };

    this.logger.log(`Financer created successfully: ${financer.id}`);
    return response;

  } catch (error) {
    this.logger.error(`Error creating financer: ${error.message}`, error.stack);

    // ✅ ROLLBACK: Delete uploaded file on failure
    if (uploadedFilename) {
      this.logger.warn(`Rolling back file upload: ${uploadedFilename}`);
      try {
        await this.fileUploadService.deleteFile('PATH_GENERAL_FINANCER', uploadedFilename);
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
   * Get a single financer by ID
   */
  async GetGeneralFinancerListMaster(id: string, meta?: Record<string, any>): Promise<FinancerResponseDto> {
    const financer = await firstValueFrom(
      this.grpcService.GetGeneralFinancerListMaster({ id, meta })
    ) as GeneralFinancerList;

    if (!financer) {
      throw new RpcException('Financer not found');
    }

    return {
      id: financer.id,
      name: financer.name,
      logo: financer.logo
        ? this.fileUploadService.buildFileUrl('UPLOAD_PATH_GENERAL_FINANCER', financer.logo) ?? undefined
        : undefined,
      sortOrder: financer.sortOrder,
      isActive: financer.isActive as boolean,
      isDeleted : financer.isDeleted ?? false,
      createdAt: financer.createdAt as Date,
      updatedAt: financer.updatedAt as Date,
    };
  }

  /**
   * Update an existing financer with optional logo
   */
async updateGeneralFinancerListMaster(
  id: string,
  dto: UpdateGeneralFinancerListDto,
  file?: Express.Multer.File,
  meta?: Record<string, any>
): Promise<FinancerResponseDto> {
  let uploadedFilename: string | undefined = undefined;
  let oldLogoFilename: string | undefined = undefined;

  try {
    // ✅ Step 1: Fetch existing financer
    this.logger.log(`Fetching existing financer: ${id}`);

    const existingFinancer = await firstValueFrom(
      this.grpcService.GetGeneralFinancerListMaster({ id })
    ) as GeneralFinancerList;

    if (!existingFinancer) {
      ResponseFactory.notFound('Financer not found'); // ✅ Use ResponseFactory
    }

    // ✅ Step 2: Upload new file if provided
    if (file) {
      this.logger.log(`Uploading new logo for financer: ${id}`);

      oldLogoFilename = existingFinancer.logo;

      const uploadResult = await this.fileUploadService.uploadFile(
        file,
        'UPLOAD_PATH_GENERAL_FINANCER', 
        true,
      );
      uploadedFilename = uploadResult.filename;

      this.logger.log(`New logo uploaded: ${uploadedFilename}`);
    }

    // ✅ Step 3: Prepare update payload
    const payload = {
      id,
      ...dto,
      logo: uploadedFilename || dto.logo || existingFinancer.logo,
      meta
    };

    // ✅ Step 4: Update financer via gRPC
    this.logger.log(`Updating financer via gRPC: ${id}`);

    const updatedFinancer = await firstValueFrom(
      this.grpcService.updateGeneralFinancerListMaster(payload)
    ) as GeneralFinancerList;

    if (!updatedFinancer) {
      throw new RpcException('GRPC service returned undefined');
    }

    // ✅ Step 5: Delete old logo ONLY after successful update AND if different
    if (oldLogoFilename && uploadedFilename && oldLogoFilename !== uploadedFilename) {
      this.logger.log(`Deleting old logo: ${oldLogoFilename}`);
      await this.fileUploadService
        .deleteFile('PATH_GENERAL_FINANCER', oldLogoFilename)
        .catch((error) => {
          this.logger.warn(`Failed to delete old logo: ${error.message}`);
          // Don't fail the request if old logo deletion fails
        });
    }

    // ✅ Step 6: Build response
    const response: FinancerResponseDto = {
      id: updatedFinancer.id,
      name: updatedFinancer.name,
      logo: updatedFinancer.logo
        ? this.fileUploadService.buildFileUrl('PATH_GENERAL_FINANCER', updatedFinancer.logo) ?? undefined
        : undefined,
      sortOrder: updatedFinancer.sortOrder,
      isActive: updatedFinancer.isActive as boolean,
      createdAt: updatedFinancer.createdAt as Date,
      updatedAt: updatedFinancer.updatedAt as Date,
    };

    this.logger.log(`Financer updated successfully: ${updatedFinancer.id}`);
    return response;

  } catch (error) {
    this.logger.error(`Error updating financer: ${error.message}`, error.stack);

    // ✅ ROLLBACK: Delete NEW file only
    if (uploadedFilename) {
      this.logger.warn(`Rolling back: Deleting new file upload: ${uploadedFilename}`);
      try {
        await this.fileUploadService.deleteFile('PATH_GENERAL_FINANCER', uploadedFilename);
        this.logger.log('New file rollback successful');
      } catch (deleteError) {
        this.logger.error(
          `Failed to delete new file during rollback: ${deleteError.message}`
        );
      }
    }

    // ✅ Old logo remains untouched (still valid in DB since update failed)
    if (oldLogoFilename) {
      this.logger.log(`Old logo preserved: ${oldLogoFilename}`);
    }

    throw error;
  }
}
  /**
   * List financers with pagination and filters
   */
  async listGeneralFinancerListMaster(pagination: any) {
    const {
      page = 1,
      limit = 10,
      sortBy = 'sortOrder',
      sortOrder = 'desc',
      searchTerm,
      dropdown = false,
      ...filters
    } = pagination;

    const filtersMap: Record<string, string> = {};
    if (searchTerm) filtersMap.searchTerm = searchTerm;
    if (sortBy) filtersMap.sortBy = sortBy;
    if (sortOrder) filtersMap.sortOrder = sortOrder;
    if (filters.isActive !== undefined) filtersMap.isActive = String(filters.isActive);
    if (filters.isDeleted !== undefined) filtersMap.isDeleted = String(filters.isDeleted);
    if (dropdown !== undefined) filtersMap.dropdown = String(dropdown);
    if (filters.createdBy) filtersMap.createdBy = filters.createdBy;
    if (filters.updatedBy) filtersMap.updatedBy = filters.updatedBy;

    const grpcPayload = {
      page,
      limit,
      filters: filtersMap,
    };

    const res = await firstValueFrom(
      this.grpcService.ListGeneralFinancerListMaster(grpcPayload)
    );

    const total = res.totalItems ?? 0;

    const itemsWithUrls: any[] = (res.items || []).map((item: any) => ({
      id: item.id,
      name: item.name,
      logo: item.logo
        ? this.fileUploadService.buildFileUrl('UPLOAD_PATH_GENERAL_FINANCER', item.logo) ?? undefined
        : undefined,
      sortOrder: item.sortOrder,
      isActive: item.isActive,
      createdAt: item.createdAt,
      updatedAt: item.updatedAt,
    }));

    return {
      items: itemsWithUrls,
      total,
      currentPage: res.currentPage ?? page,
      totalPages: res.totalPages ?? (limit > 0 ? Math.ceil(total / limit) : 1),
    };
  }

  /**
   * Delete one or more financers
   */
async deleteGeneralFinancerListMaster(
  dto: DeleteDto, 
  meta?: Record<string, any>
): Promise<any> {
  try {
    this.logger.log(`Deleting financers: ${dto.ids.join(', ')}`);

    // ✅ Step 1: Fetch all financers to get their logo filenames
    const financersToDelete = await Promise.all(
      dto.ids.map(async (id) => {
        try {
          const financer = await firstValueFrom(
            this.grpcService.GetGeneralFinancerListMaster({ id })
          ) as GeneralFinancerList;
          return financer;
        } catch (error) {
          this.logger.warn(`Financer not found: ${id}`);
          return null;
        }
      })
    );

    // ✅ Step 2: Delete from database via gRPC
    const result = await firstValueFrom(
      this.grpcService.deleteGeneralFinancerListMaster({ 
        ids: dto.ids, 
        meta 
      })
    );

    // ✅ Step 3: Delete associated logo files (after successful DB deletion)
    const deletePromises = financersToDelete
      .filter(financer => financer && financer.logo) // Only those with logos
      .map(async (financer) => {
        try {
          this.logger.log(`Deleting logo file: ${financer!.logo}`);
          await this.fileUploadService.deleteFile(
            'PATH_GENERAL_FINANCER', 
            financer!.logo!
          );
          this.logger.log(`Logo deleted: ${financer!.logo}`);
        } catch (error) {
          this.logger.warn(
            `Failed to delete logo for financer ${financer!.id}: ${error.message}`
          );
          // Don't fail the entire delete operation if file deletion fails
        }
      });

    // Execute all file deletions (non-blocking)
    await Promise.allSettled(deletePromises);

    this.logger.log(`Financers deleted successfully: ${dto.ids.length} records`);
    return result;

  } catch (error) {
    this.logger.error(`Error deleting financers: ${error.message}`, error.stack);
    throw error;
  }
}

  async GeneralFinancerListMasterSearch(searchDto: SearchGeneralFinancerListDto) {
    return await firstValueFrom(
      this.grpcService.SearchGeneralFinancerListMaster(searchDto)
    );
  }
}