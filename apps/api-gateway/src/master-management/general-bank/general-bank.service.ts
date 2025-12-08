import { firstValueFrom, Observable } from 'rxjs';
import { Inject, Logger } from "@nestjs/common";
import { RpcException, type ClientGrpc } from '@nestjs/microservices';
import { bankResponseDto, CreateGeneralBankDto, UpdateGeneralBankDto } from '../dtos/general-bank.dto';
import { GeneralBankInterface } from '../interfaces/general-bank.interface';
import { DeleteDto } from '@app/shared/dtos/pagination.dto';
import { FileUploadService } from '@app/shared/uploads/file-upload/file-upload.service';

interface GeneralBankGrpc {
 createGeneralBank(data: CreateGeneralBankDto,meta?: Record<string, any>): Observable<GeneralBankInterface>;
  getGeneralBank(data: { id: string ,meta?: Record<string, any>}): Observable<GeneralBankInterface>;
  listGeneralBank(data: { page: number; limit: number , filters: Record<string, string>;}): Observable<{
    items: GeneralBankInterface[];
    totalItems: number;
    currentPage: number;
    totalPages: number;
  }>;

  updateGeneralBank(data: { id: string,meta?: Record<string, any> } & UpdateGeneralBankDto): Observable<GeneralBankInterface>;
  deleteGeneralBank(data: { ids: string[] ,meta?: Record<string, any>}): Observable<{}>;

}

export class GeneralBankService {
  private readonly logger = new Logger(GeneralBankService.name);
  private grpcService: GeneralBankGrpc;

  constructor(
    @Inject('MASTER_MANAGEMENT') private readonly client: ClientGrpc,
    private readonly fileUploadService: FileUploadService,
  ) { }

  onModuleInit() {
    this.grpcService = this.client.getService<GeneralBankGrpc>('MasterManagementService');
  }

  /**
   * Create a new bank with optional logo
   */
  async createGeneralBank(
    dto: CreateGeneralBankDto,
    file?: Express.Multer.File,
    meta?: Record<string, any>
  ): Promise<bankResponseDto> {
    let uploadedFilename: string | undefined = undefined;

    try {
      // Step 1: Upload file if provided
      if (file) {
        this.logger.log(`Uploading logo for bank: ${dto.name}`);

        const uploadResult = await this.fileUploadService.uploadFile(
          file,
          'UPLOAD_PATH_GENERAL_BANK',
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

      this.logger.log(`Creating bank via gRPC: ${dto.name}`);

      const generalBank = await firstValueFrom(
        this.grpcService.createGeneralBank(payload)
      ) as GeneralBankInterface;

      if (!generalBank) {
        throw new RpcException('GRPC service returned undefined');
      }

      const response: bankResponseDto = {
        id: generalBank.id,
        name: generalBank.name,
        logo: generalBank.logo 
          ? this.fileUploadService.buildFileUrl('UPLOAD_PATH_GENERAL_BANK', generalBank.logo) ?? undefined
          : undefined,
        isActive: generalBank.isActive as boolean,
        createdAt: generalBank.createdAt as Date,
        updatedAt: generalBank.updatedAt as Date,
      };

      this.logger.log(`Bank created successfully: ${generalBank.id}`);
      return response;

    } catch (error) {
      this.logger.error(`Error creating bank: ${error.message}`, error.stack);

      if (uploadedFilename) {
        this.logger.warn(`Rolling back file upload: ${uploadedFilename}`);
        try {
          await this.fileUploadService.deleteFile('UPLOAD_PATH_GENERAL_BANK', uploadedFilename);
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
   * Get a single bank by ID
   */
  async getGeneralBank(id: string ,meta?: Record<string, any>): Promise<bankResponseDto> {
    const generalBank = await firstValueFrom(
      this.grpcService.getGeneralBank({ id })
    ) as GeneralBankInterface;

    if (!generalBank) {
      throw new RpcException('Bank not found');
    }

    return {
      id: generalBank.id,
      name: generalBank.name,
      logo: generalBank.logo 
        ? this.fileUploadService.buildFileUrl('UPLOAD_PATH_GENERAL_BANK', generalBank.logo) ?? undefined
        : undefined,
      isActive: generalBank.isActive as boolean,
      createdAt: generalBank.createdAt as Date,
      updatedAt: generalBank.updatedAt as Date,
    };
  }

  /**
   * Update an existing bank with optional logo
   */
  async updateGeneralBank(
    id: string,
    dto: UpdateGeneralBankDto,
    file?: Express.Multer.File,
    meta?: Record<string, any>
  ): Promise<bankResponseDto> {
    let uploadedFilename: string | undefined = undefined;
    let oldLogoFilename: string | undefined = undefined;

    try {
      this.logger.log(`Fetching existing bank: ${id}`);

      const existingBank = await firstValueFrom(
        this.grpcService.getGeneralBank({ id })
      ) as GeneralBankInterface;

      if (!existingBank) {
        throw new RpcException('Bank not found');
      }

      if (file) {
        this.logger.log(`Uploading new logo for bank: ${id}`);

        // Store old filename for deletion later
        oldLogoFilename = existingBank.logo;

        const uploadResult = await this.fileUploadService.uploadFile(
          file,
          'UPLOAD_PATH_GENERAL_BANK',
          true,
        );
        uploadedFilename = uploadResult.filename;

        this.logger.log(`New logo uploaded: ${uploadedFilename}`);
      }

      // Step 3: Prepare update payload
      const payload = {
        id,
        ...dto,
        logo: uploadedFilename || dto.logo || existingBank.logo,
        meta
      };

      // Step 4: Update bank via gRPC
      this.logger.log(`Updating bank via gRPC: ${id}`);

      const updatedBank = await firstValueFrom(
        this.grpcService.updateGeneralBank(payload)
      ) as GeneralBankInterface;

      if (!updatedBank) {
        throw new RpcException('GRPC service returned undefined');
      }

      // Step 5: Delete old logo if new one was uploaded
      if (oldLogoFilename && uploadedFilename) {
        this.logger.log(`Deleting old logo: ${oldLogoFilename}`);
        await this.fileUploadService.deleteFile('UPLOAD_PATH_GENERAL_BANK', oldLogoFilename).catch((error) => {
          this.logger.warn(`Failed to delete old logo: ${error.message}`);
        });
      }

      const response: bankResponseDto = {
        id: updatedBank.id,
        name: updatedBank.name,
        logo: updatedBank.logo 
          ? this.fileUploadService.buildFileUrl('UPLOAD_PATH_GENERAL_BANK', updatedBank.logo) ?? undefined
          : undefined,
        isActive: updatedBank.isActive as boolean,
        createdAt: updatedBank.createdAt as Date,
        updatedAt: updatedBank.updatedAt as Date,
      };

      this.logger.log(`Bank updated successfully: ${updatedBank.id}`);
      return response;

    } catch (error) {
      this.logger.error(`Error updating bank: ${error.message}`, error.stack);

      // Rollback: Delete newly uploaded file
      if (uploadedFilename) {
        this.logger.warn(`Rolling back new file upload: ${uploadedFilename}`);
        try {
          await this.fileUploadService.deleteFile('UPLOAD_PATH_GENERAL_BANK', uploadedFilename);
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
   * List banks with pagination and filters
   */
  async listGeneralBank(pagination: any) {
    const {
      page = 1,
      limit = 10,
      sortBy = 'createdAt',
      sortOrder = 'desc',
      searchTerm,
      dropdown = false,
      ...filters
    } = pagination;

    const filtersMap: Record<string, string> = {};
    if (searchTerm) filtersMap.searchTerm = searchTerm;
    if (sortBy) filtersMap.sortBy = sortBy;
    if (sortOrder) filtersMap.sortOrder = sortOrder;
    if (filters.active !== undefined) filtersMap.active = String(filters.active);
    if (filters.deleted !== undefined) filtersMap.deleted = String(filters.deleted);
    if (dropdown !== undefined) filtersMap.dropdown = String(dropdown);
    if (filters.createdBy) filtersMap.createdBy = filters.createdBy;
    if (filters.updatedBy) filtersMap.updatedBy = filters.updatedBy;
    
    const grpcPayload = {
      page,
      limit,
      filters: filtersMap,
    };
    
    const res = await firstValueFrom(
      this.grpcService.listGeneralBank(grpcPayload)
    );

    const total = res.totalItems ?? 0;

    const itemsWithUrls: bankResponseDto[] = (res.items || []).map((item: any) => ({
      id: item.id,
      name: item.name,
      logo: item.logo 
        ? this.fileUploadService.buildFileUrl('UPLOAD_PATH_GENERAL_BANK', item.logo) ?? undefined
        : undefined,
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
   * Delete one or more banks
   */
  async deleteGeneralBank(dto: DeleteDto, meta?: Record<string, any>): Promise<any> {
    // Fetch banks to delete their logos
    for (const id of dto.ids) {
      try {
        const bank = await firstValueFrom(
          this.grpcService.getGeneralBank({ id })
        ) as GeneralBankInterface;

        if (bank?.logo) {
          this.logger.log(`Deleting logo for bank ${id}: ${bank.logo}`);
          await this.fileUploadService.deleteFile('UPLOAD_PATH_GENERAL_BANK', bank.logo).catch((error) => {
            this.logger.warn(`Failed to delete logo: ${error.message}`);
          });
        }
      } catch (error) {
        this.logger.warn(`Could not fetch bank ${id} for logo deletion: ${error.message}`);
      }
    }

    return await firstValueFrom(
      this.grpcService.deleteGeneralBank({ ids: dto.ids, meta  })
    );
  }
}