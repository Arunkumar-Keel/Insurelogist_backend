import { Injectable, OnModuleInit, Inject, Logger } from '@nestjs/common';
import type { ClientGrpc } from '@nestjs/microservices';
import { Observable, firstValueFrom } from 'rxjs';
import { RpcException } from '@nestjs/microservices';
import { insurerMaster } from '../interfaces/insurer-master.interface';
import { CreateInsurerDto, UpdateInsurerDto } from '../dtos/insurer-master.dto';
import { DeleteDto } from '@app/shared/dtos/pagination.dto';
import { FileUploadService } from '@app/shared/uploads/file-upload/file-upload.service';

interface generalInsurerServiceGrpc {
  createInsurer(data: CreateInsurerDto, meta?: Record<string, any>): Observable<insurerMaster>;
  GetInsurer(data: { id: string, meta?: Record<string, any> }): Observable<insurerMaster>;
  listInsurers(data: { page: number; limit: number; filters: Record<string, string> }): Observable<{
    items: insurerMaster[];
    totalItems: number;
    currentPage: number;
    totalPages: number;
  }>;
  updateInsurer(data: { id: string, meta?: Record<string, any> } & UpdateInsurerDto): Observable<insurerMaster>;
  deleteInsurer(data: { ids: string[], meta?: Record<string, any> }): Observable<{}>;
  BulkUpload(data: { entity: string; filename: string; file: Buffer }): Observable<{
    success: boolean;
    message: string;
    insertedCount: number;
  }>;
}

@Injectable()
export class InsurerMasterService implements OnModuleInit {
  private readonly logger = new Logger(InsurerMasterService.name);
  private grpcService: generalInsurerServiceGrpc;

  constructor(
    @Inject('MASTER_MANAGEMENT') private readonly client: ClientGrpc,
    private readonly fileUploadService: FileUploadService,
  ) { }

  onModuleInit() {
    this.grpcService = this.client.getService<generalInsurerServiceGrpc>('MasterManagementService');
  }

  /**
   * Create a new insurer with optional logo
   */
  async createInsurerMaster(
    dto: CreateInsurerDto,
    file?: Express.Multer.File,
    meta?: Record<string, any>
  ) {
    let uploadedFilename: string | undefined = undefined;

    try {
      // Upload file if provided
      if (file) {
        this.logger.log(`Uploading logo for insurer: ${dto.companyName}`);

        const uploadResult = await this.fileUploadService.uploadFile(
          file,
          'UPLOAD_PATH_GENERAL_INSURER',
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

      this.logger.log(`Creating insurer via gRPC: ${dto.companyName}`);

      const generalInsurer = await firstValueFrom(
        this.grpcService.createInsurer(payload)
      ) as insurerMaster;

      if (!generalInsurer) {
        throw new RpcException('GRPC service returned undefined');
      }

      const response: any = {
        id: generalInsurer.id,
        companyName: generalInsurer.companyName,
        companyCode: generalInsurer.companyCode,
        companyType: generalInsurer.companyType,
        logo: generalInsurer.logo
          ? this.fileUploadService.buildFileUrl('UPLOAD_PATH_GENERAL_INSURER', generalInsurer.logo) ?? undefined
          : undefined,
        websiteUrl: generalInsurer.websiteUrl,
        isMotor: generalInsurer.isMotor as boolean,
        isHealth: generalInsurer.isHealth as boolean,
        sortOrder: generalInsurer.sortOrder,
        isActive: generalInsurer.isActive as boolean,
        createdAt: generalInsurer.createdAt as string,
        updatedAt: generalInsurer.updatedAt as string,
      };

      this.logger.log(`Insurer created successfully: ${generalInsurer.id}`);
      return response;

    } catch (error) {
      this.logger.error(`Error creating insurer: ${error.message}`, error.stack);
      throw error;
    }
  }

  /**
   * Get a single insurer by ID
   */
  async getInsurerMaster(id: string, meta?: Record<string, any>) {
    const generalInsurer = await firstValueFrom(
      this.grpcService.GetInsurer({ id, meta })
    ) as insurerMaster;

    if (!generalInsurer) {
      throw new RpcException('Insurer not found');
    }

    return {
      id: generalInsurer.id,
      companyName: generalInsurer.companyName,
      companyCode: generalInsurer.companyCode,
      companyType: generalInsurer.companyType,
      logo: generalInsurer.logo
        ? this.fileUploadService.buildFileUrl('UPLOAD_PATH_GENERAL_INSURER', generalInsurer.logo) ?? undefined
        : undefined,
      websiteUrl: generalInsurer.websiteUrl,
      isMotor: generalInsurer.isMotor as boolean,
      isHealth: generalInsurer.isHealth as boolean,
      sortOrder: generalInsurer.sortOrder,
      isActive: generalInsurer.isActive as boolean,
      createdAt: generalInsurer.createdAt as string,
      updatedAt: generalInsurer.updatedAt as string,
    };
  }

  /**
   * Update an existing insurer with optional logo
   */
  async updateInsurerMaster(
    id: string,
    dto: UpdateInsurerDto,
    file?: Express.Multer.File,
    meta?: Record<string, any>
  ) {
    let uploadedFilename: string | undefined = undefined;

    try {
      this.logger.log(`Fetching existing insurer: ${id}`);

      const existingInsurer = await firstValueFrom(
        this.grpcService.GetInsurer({ id })
      ) as insurerMaster;

      if (!existingInsurer) {
        throw new RpcException('Insurer not found');
      }

      if (file) {
        this.logger.log(`Uploading new logo for insurer: ${id}`);

        const uploadResult = await this.fileUploadService.uploadFile(
          file,
          'UPLOAD_PATH_GENERAL_INSURER',
          true,
        );
        uploadedFilename = uploadResult.filename;

        this.logger.log(`New logo uploaded: ${uploadedFilename}`);
      }

      // Prepare update payload
      const payload = {
        id,
        ...dto,
        logo: uploadedFilename || dto.logo || existingInsurer.logo,
        meta
      };

      // Update insurer via gRPC
      this.logger.log(`Updating insurer via gRPC: ${id}`);

      const updatedInsurer = await firstValueFrom(
        this.grpcService.updateInsurer(payload)
      ) as insurerMaster;

      if (!updatedInsurer) {
        throw new RpcException('GRPC service returned undefined');
      }

      const response: any = {
        id: updatedInsurer.id,
        companyName: updatedInsurer.companyName,
        companyCode: updatedInsurer.companyCode,
        companyType: updatedInsurer.companyType,
        logo: updatedInsurer.logo
          ? this.fileUploadService.buildFileUrl('UPLOAD_PATH_GENERAL_INSURER', updatedInsurer.logo) ?? undefined
          : undefined,
        websiteUrl: updatedInsurer.websiteUrl,
        isMotor: updatedInsurer.isMotor as boolean,
        isHealth: updatedInsurer.isHealth as boolean,
        sortOrder: updatedInsurer.sortOrder,
        isActive: updatedInsurer.isActive as boolean,
        createdAt: updatedInsurer.createdAt as string,
        updatedAt: updatedInsurer.updatedAt as string,
      };

      this.logger.log(`Insurer updated successfully: ${updatedInsurer.id}`);
      return response;

    } catch (error) {
      this.logger.error(`Error updating insurer: ${error.message}`, error.stack);
      throw error;
    }
  }

  /**
   * List insurers with pagination and filters
   */
  async listInsurerMaster(pagination: any) {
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
    if (filters.isActive !== undefined) filtersMap.isActive = String(filters.isActive);
    if (filters.isMotor !== undefined) filtersMap.isMotor = String(filters.isMotor);
    if (filters.isHealth !== undefined) filtersMap.isHealth = String(filters.isHealth);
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
      this.grpcService.listInsurers(grpcPayload)
    );

    const total = res.totalItems ?? 0;

    const itemsWithUrls: any[] = (res.items || []).map((item: any) => ({
      id: item.id,
      companyName: item.companyName,
      companyCode: item.companyCode,
      companyType: item.companyType,
      logo: item.logo
        ? this.fileUploadService.buildFileUrl('UPLOAD_PATH_GENERAL_INSURER', item.logo) ?? undefined
        : undefined,
      websiteUrl: item.websiteUrl,
      isMotor: item.isMotor,
      isHealth: item.isHealth,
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
   * Delete one or more insurers
   */
  async deleteInsurerMaster(dto: DeleteDto, meta?: Record<string, any>): Promise<any> {
    return await firstValueFrom(
      this.grpcService.deleteInsurer({ ids: dto.ids, meta })
    );
  }
}