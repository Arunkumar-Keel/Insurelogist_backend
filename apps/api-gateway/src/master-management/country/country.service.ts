import { Inject, Injectable, Logger } from '@nestjs/common';
import type { ClientGrpc } from '@nestjs/microservices';
import { firstValueFrom, Observable } from 'rxjs';
import { RpcException } from '@nestjs/microservices';
import { SearchGeneralCountryDto, UpdateGeneralCountryDto, CreateGeneralCountryDto } from '../../master-management/country/dto/country.dto';
import { CountryValue } from '../../master-management/country/interfaces/general-country.interface';
import { DeleteDto } from '@app/shared/dtos/pagination.dto';
import { FileUploadService } from '@app/shared/uploads/file-upload/file-upload.service';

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
  console.log('=== FILE UPLOAD DEBUG ===');
        console.log('File received:', {
          originalname: file.originalname,
          mimetype: file.mimetype,
          size: file.size
        });
        const uploadResult = await this.fileUploadService.uploadFile(
          file,
          'general_country',
          true,
        );

        uploadedFilename = uploadResult.filename;
        console.log('✅ File uploaded successfully:', uploadedFilename);
        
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
          console.log('=== GRPC RESPONSE ===');
      console.log('Response from gRPC:', JSON.stringify(country, null, 2));


      if (!country) {
        throw new RpcException('GRPC service returned undefined');
      }
         let logoUrl: string | undefined = undefined;
      if (country.logo) {
        logoUrl = this.fileUploadService.buildFileUrl('general_country', country.logo ) as string;
        console.log('=== LOGO URL BUILD ===');
        console.log('Logo filename from gRPC:', country.logo);
        console.log('Built logo URL:', logoUrl);
      }

      const response: CountryValue = {
        ...country,
        logo: country.logo 
          ? this.fileUploadService.buildFileUrl('general_country', country.logo) ?? undefined
          : undefined,
      };

      this.logger.log(`Country created successfully: ${country.id}`);
      return response;

    } catch (error) {
      this.logger.error(`Error creating country: ${error.message}`, error.stack);

      if (uploadedFilename) {
        this.logger.warn(`Rolling back file upload: ${uploadedFilename}`);
        try {
          await this.fileUploadService.deleteFile('general_country', uploadedFilename);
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
    console.log('Country from gRPC:', JSON.stringify(country, null, 2));

    if (!country) {
      throw new RpcException('Country not found');
    }

    return {
      ...country,
      logo: country.logo 
        ? this.fileUploadService.buildFileUrl('general_country', country.logo) ?? undefined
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
    console.log('resresres',res);
    
    const total = res.total ?? res.totalItems ?? res.items?.length ?? 0;

    const itemsWithUrls = (res.items || []).map((item: any) => ({
      ...item,
      logo: item.logo 
        ? this.fileUploadService.buildFileUrl('general_country', item.logo) ?? undefined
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
        throw new RpcException('Country not found');
      }

      if (file) {
        this.logger.log(`Uploading new logo for country: ${id}`);

        oldLogoFilename = existingCountry.logo;

        const uploadResult = await this.fileUploadService.uploadFile(
          file,
          'general_country',
          true,
        );
        uploadedFilename = uploadResult.filename;

        this.logger.log(`New logo uploaded: ${uploadedFilename}`);
      }

      const payload = {
        id,
        meta,
        ...dto,
        logo: uploadedFilename || dto.logo || existingCountry.logo,
      };

      this.logger.log(`Updating country via gRPC: ${id}`);

      const updatedCountry = await firstValueFrom(
        this.grpcService.updateGeneralCountry(payload)
      ) as CountryValue;

      if (!updatedCountry) {
        throw new RpcException('GRPC service returned undefined');
      }

      if (oldLogoFilename && uploadedFilename) {
        this.logger.log(`Deleting old logo: ${oldLogoFilename}`);
        await this.fileUploadService.deleteFile('general_country', oldLogoFilename).catch((error) => {
          this.logger.warn(`Failed to delete old logo: ${error.message}`);
        });
      }

      const response: CountryValue = {
        ...updatedCountry,
        logo: updatedCountry.logo 
          ? this.fileUploadService.buildFileUrl('general_country', updatedCountry.logo) ?? undefined
          : undefined,
      };

      this.logger.log(`Country updated successfully: ${updatedCountry.id}`);
      return response;

    } catch (error) {
      this.logger.error(`Error updating country: ${error.message}`, error.stack);

      if (uploadedFilename) {
        this.logger.warn(`Rolling back new file upload: ${uploadedFilename}`);
        try {
          await this.fileUploadService.deleteFile('general_country', uploadedFilename);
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
          await this.fileUploadService.deleteFile('general_country', country.logo).catch((error) => {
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