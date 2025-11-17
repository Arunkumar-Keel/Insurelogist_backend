import { Inject, Injectable } from '@nestjs/common';
import { firstValueFrom, Observable } from 'rxjs';
import { Logger } from '@nestjs/common';
import { RpcException, type ClientGrpc } from '@nestjs/microservices';
import { CreateGeneralFinancerListDto, SearchGeneralFinancerListDto, UpdateGeneralFinancerListDto } from './dto/general-financer-list-master.dto';
import { GeneralFinancerList } from './interface/general-financer-list-master.interface';
import { DeleteDto } from '@app/shared/dtos/pagination.dto';
import { FileUploadService } from '@app/shared/uploads/file-upload/file-upload.service';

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
  isDeleted: boolean;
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
      // Upload file if provided
      if (file) {
        this.logger.log(`Uploading logo for financer: ${dto.name}`);

        const uploadResult = await this.fileUploadService.uploadFile(
          file,
          'general_financer',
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

      const response: any = {
        id: financer.id,
        name: financer.name,
        logo: financer.logo
          ? this.fileUploadService.buildFileUrl('general_financer', financer.logo) ?? undefined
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
        ? this.fileUploadService.buildFileUrl('general_financer', financer.logo) ?? undefined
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

    try {
      this.logger.log(`Fetching existing financer: ${id}`);

      const existingFinancer = await firstValueFrom(
        this.grpcService.GetGeneralFinancerListMaster({ id })
      ) as GeneralFinancerList;

      if (!existingFinancer) {
        throw new RpcException('Financer not found');
      }

      if (file) {
        this.logger.log(`Uploading new logo for financer: ${id}`);

        const uploadResult = await this.fileUploadService.uploadFile(
          file,
          'general_financer',
          true,
        );
        uploadedFilename = uploadResult.filename;

        this.logger.log(`New logo uploaded: ${uploadedFilename}`);
      }

      // Prepare update payload
      const payload = {
        id,
        ...dto,
        logo: uploadedFilename || dto.logo || existingFinancer.logo,
        meta
      };

      // Update financer via gRPC
      this.logger.log(`Updating financer via gRPC: ${id}`);

      const updatedFinancer = await firstValueFrom(
        this.grpcService.updateGeneralFinancerListMaster(payload)
      ) as GeneralFinancerList;

      if (!updatedFinancer) {
        throw new RpcException('GRPC service returned undefined');
      }

      const response: any = {
        id: updatedFinancer.id,
        name: updatedFinancer.name,
        logo: updatedFinancer.logo
          ? this.fileUploadService.buildFileUrl('general_financer', updatedFinancer.logo) ?? undefined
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
        ? this.fileUploadService.buildFileUrl('general_financer', item.logo) ?? undefined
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
  async deleteGeneralFinancerListMaster(dto: DeleteDto, meta?: Record<string, any>): Promise<any> {
    return await firstValueFrom(
      this.grpcService.deleteGeneralFinancerListMaster({ ids: dto.ids, meta })
    );
  }

  async GeneralFinancerListMasterSearch(searchDto: SearchGeneralFinancerListDto) {
    return await firstValueFrom(
      this.grpcService.SearchGeneralFinancerListMaster(searchDto)
    );
  }
}