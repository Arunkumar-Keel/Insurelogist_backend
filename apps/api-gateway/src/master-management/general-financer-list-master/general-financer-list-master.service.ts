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
    
    return financer;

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
    ) as any

    if (!financer) {
      throw ResponseFactory.notFound('Financer not found');
    }
    console.log('financersssssssss', financer);
    
    return financer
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
    this.logger.log(`Financer updated successfully: ${updatedFinancer.id}`);
    return updatedFinancer;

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
  filters: innerFilters = {},   
} = pagination;

const finalSearch = searchTerm ?? innerFilters.searchTerm;

const payload = {
  page,
  limit,
  ...innerFilters,
  sortBy,
  sortOrder,
  searchTerm: finalSearch,
  dropdown,
};
    const res: any = await firstValueFrom(this.grpcService.ListGeneralFinancerListMaster(payload));
    const total = res.totalItems ?? 0;

   

    return {
      items: res.items,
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

    const result = await firstValueFrom(
      this.grpcService.deleteGeneralFinancerListMaster({ 
        ids: dto.ids, 
        meta 
      })
    );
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