import { Inject, Injectable, Logger } from '@nestjs/common';
import type { ClientGrpc } from '@nestjs/microservices';
import { firstValueFrom, Observable } from 'rxjs';
import { RpcException } from '@nestjs/microservices';
import { SearchGeneralCountryDto, UpdateGeneralCountryDto, CreateGeneralCountryDto } from '../../master-management/country/dto/country.dto';
import { CountryValue } from '../../master-management/country/interfaces/general-country.interface';
import { DeleteDto } from '@app/shared/dtos/pagination.dto';
import { FileUploadService } from '@app/shared/uploads/file-upload/file-upload.service';
import { ResponseFactory } from '@app/shared';

interface IMasterManagementServiceGrpc {
  createGeneralCountry(data: CreateGeneralCountryDto): Observable<CountryValue>;
  listGeneralCountries(data: {
    page: number;
    limit: number;
    name?: string;
    code?: string;
    displayName?: string;
    isActive?: boolean;
    createdBy?: string;
    updatedBy?: string;
    isDeleted?: boolean;
    sortBy?: string;
    sortOrder?: string;
    searchTerm?: string;
    dropdown?: boolean;
  }): Observable<{
    items: CountryValue[];
    totalItems: number;
    currentPage: number;
    totalPages: number;
  }>;


  getGeneralCountry(data: { id: string ;meta?: Record<string, any>}): Observable<CountryValue>;
  updateGeneralCountry(data: { id: string;meta?: Record<string, any> } & UpdateGeneralCountryDto): Observable<CountryValue>;
  deleteGeneralCountry(data: { ids: string[];meta?: Record<string, any> }): Observable<any>;
  countrySearch(data: SearchGeneralCountryDto): Observable<{ items: SearchGeneralCountryDto[]; total: number }>;
}

@Injectable()
export class CountryService {
  private readonly logger = new Logger(CountryService.name);
  private grpcService: IMasterManagementServiceGrpc;

  constructor(
    @Inject('MASTER_MANAGEMENT') private readonly client: ClientGrpc,
    private readonly fileUploadService: FileUploadService,
  ) { }

  onModuleInit() {
    this.grpcService = this.client.getService<IMasterManagementServiceGrpc>('MasterManagementService');
  }

  /**
   * Create a new country with optional logo
   */
  async createGeneralCountry(
    dto: CreateGeneralCountryDto,
    file?: Express.Multer.File,
    meta?: Record<string, any>
  ): Promise<CountryValue> {
    let uploadedFilename: string | undefined = undefined;

    try {
      if (file) {
      console.log(`Uploading logo for country: ${dto.name}`);

        const uploadResult = await this.fileUploadService.uploadFile(
          file,
          'UPLOAD_PATH_GENERAL_COUNTRY',
          true,
        );

        uploadedFilename = uploadResult.filename;        
        this.logger.log(`Logo uploaded: ${uploadedFilename}`);
      }
       
      const payload: any = {
        meta,
        ...dto,
        logo: uploadedFilename,
      };
console.log('payloadpayload', payload);

      const country = await firstValueFrom(
        this.grpcService.createGeneralCountry(payload)
      ) as any;
    
      if (!country) {
        throw new RpcException('GRPC service returned undefined');
      }

      const response: CountryValue = {
        ...country,
        logo: country.logo 
          ? this.fileUploadService.buildFileUrl('UPLOAD_PATH_GENERAL_COUNTRY', country.logo) ?? undefined
          : undefined,
      };

      this.logger.log(`Country created successfully: ${country.id}`);
      return response;

    } catch (error) {
      this.logger.error(`Error creating country: ${error.message}`, error.stack);

      if (uploadedFilename) {
        this.logger.warn(`Rolling back file upload: ${uploadedFilename}`);
        try {
          await this.fileUploadService.deleteFile('UPLOAD_PATH_GENERAL_COUNTRY', uploadedFilename);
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
   * Get a single country by ID
   */
  async getCountry(id: string,  meta?: Record<string, any>): Promise<CountryValue> {
    const country = await firstValueFrom(
      this.grpcService.getGeneralCountry({ id , meta })
    ) as CountryValue;

    if (!country) {
      throw new RpcException('Country not found');
    }

    return {
      ...country,
      logo: country.logo 
        ? this.fileUploadService.buildFileUrl('UPLOAD_PATH_GENERAL_COUNTRY', country.logo) ?? undefined
        : undefined,
    };
  }

  /**
   * List countries with pagination and filters
   */
  async listCountry(
    pagination: {
      page?: number;
      limit?: number;
      name?: string;
      code?: string;
      isActive?: boolean;
      displayName?: string;
      createdBy?: string;
      updatedBy?: string;
      deleted?: boolean;
      sortBy?: string;
      searchTerm?: string;
      dropdown?: boolean;
      sortOrder?: 'asc' | 'desc';
    }
  ): Promise<{
    items: any[];
    total: number;
    currentPage: number;
    totalPages: number;
    limit: number;
  }> {
    const {
      page = 1,
      limit = 10,
      name,
      code,
      isActive,
      displayName,
      createdBy,
      updatedBy,
      deleted,
      sortBy = "createdAt",
      sortOrder = "desc",
      searchTerm,
      dropdown = false
    } = pagination;

    const payload = {
      page,
      limit,
      name,
      code,
      isActive,
      displayName,
      createdBy,
      updatedBy,
      deleted,
      sortBy,
      sortOrder,
      searchTerm,
      dropdown,
    };

    const res: any = await firstValueFrom(this.grpcService.listGeneralCountries(payload));
    
    const total = res.total ?? res.totalItems ?? res.items?.length ?? 0;

    const itemsWithUrls = (res.items || []).map((item: any) => ({
      ...item,
      logo: item.logo 
        ? this.fileUploadService.buildFileUrl('UPLOAD_PATH_GENERAL_COUNTRY', item.logo) ?? undefined
        : undefined,
    }));

    return {
      items: itemsWithUrls,
      total,
      currentPage: res.currentPage ?? page,
      limit: limit || 0,
      totalPages: res.totalPages ?? (limit ? Math.ceil(total / limit) : 0),
    };
  }

  /**
   * Update an existing country with optional logo
   */
 async updateCountry(
  id: string,
  dto: UpdateGeneralCountryDto,
  file?: Express.Multer.File,
  meta?: Record<string, any>
): Promise<CountryValue> {
  let uploadedFilename: string | undefined = undefined;
  let oldLogoFilename: string | undefined = undefined;

  try {
    this.logger.log(`Fetching existing country: ${id}`);

    const existingCountry = await firstValueFrom(
      this.grpcService.getGeneralCountry({ id })
    ) as CountryValue;

    if (!existingCountry) {
      ResponseFactory.notFound('Country not found'); 
    }

    // Step 1: Upload new file if provided
    if (file) {
      this.logger.log(`Uploading new logo for country: ${id}`);

      oldLogoFilename = existingCountry.logo;

      const uploadResult = await this.fileUploadService.uploadFile(
        file,
        'UPLOAD_PATH_GENERAL_COUNTRY',
        true,
      );
      uploadedFilename = uploadResult.filename;

      this.logger.log(`New logo uploaded: ${uploadedFilename}`);
    }

    //  Step 2: Prepare payload
    const payload = {
      id,
      meta,
      ...dto,
      logo: uploadedFilename || dto.logo || existingCountry.logo,
    };

    // Step 3: Update via gRPC
    this.logger.log(`Updating country via gRPC: ${id}`);

    const updatedCountry = await firstValueFrom(
      this.grpcService.updateGeneralCountry(payload)
    ) as CountryValue;

    if (!updatedCountry) {
      throw new RpcException('GRPC service returned undefined');
    }

    // Step 4: Delete old logo ONLY after successful update AND if different
    if (oldLogoFilename && uploadedFilename && oldLogoFilename !== uploadedFilename) {
      this.logger.log(`Deleting old logo: ${oldLogoFilename}`);
      await this.fileUploadService
        .deleteFile('PATH_GENERAL_COUNTRY', oldLogoFilename)
        .catch((error) => {
          this.logger.warn(`Failed to delete old logo: ${error.message}`);
          // Don't fail the request if old logo deletion fails
        });
    }

    //Step 5: Build response
    const response: CountryValue = {
      ...updatedCountry,
      logo: updatedCountry.logo 
        ? this.fileUploadService.buildFileUrl('PATH_GENERAL_COUNTRY', updatedCountry.logo) ?? undefined
        : undefined,
    };

    this.logger.log(`Country updated successfully: ${updatedCountry.id}`);
    return response;

  } catch (error) {
    this.logger.error(`Error updating country: ${error.message}`, error.stack);

    // ROLLBACK: Delete NEW file only
    if (uploadedFilename) {
      this.logger.warn(`Rolling back: Deleting new file upload: ${uploadedFilename}`);
      try {
        await this.fileUploadService.deleteFile('PATH_GENERAL_COUNTRY', uploadedFilename);
        this.logger.log('New file rollback successful');
      } catch (deleteError) {
        this.logger.error(
          `Failed to delete new file during rollback: ${deleteError.message}`
        );
      }
    }

    // Old logo remains untouched (still valid in DB since update failed)
    if (oldLogoFilename) {
      this.logger.log(`Old logo preserved: ${oldLogoFilename}`);
    }

    throw error;
  }
}

  /**
   * Delete one or more countries
   */
  async deleteCountry(dto: DeleteDto, meta?: Record<string, any>): Promise<any> {
    for (const id of dto.ids) {
      try {
        const country = await firstValueFrom(
          this.grpcService.getGeneralCountry({ id , meta})
        ) as CountryValue;

        if (country?.logo) {
          this.logger.log(`Deleting logo for country ${id}: ${country.logo}`);
          await this.fileUploadService.deleteFile('UPLOAD_PATH_GENERAL_COUNTRY', country.logo).catch((error) => {
            this.logger.warn(`Failed to delete logo: ${error.message}`);
          });
        }
      } catch (error) {
        this.logger.warn(`Could not fetch country ${id} for logo deletion: ${error.message}`);
      }
    }

    return await firstValueFrom(
      this.grpcService.deleteGeneralCountry({ ids: dto.ids,meta })
    );
  }

  async countrySearch(searchDto: SearchGeneralCountryDto) {
    return await firstValueFrom(
      this.grpcService.countrySearch(searchDto)
    );
  }
}