import { Inject, Injectable } from '@nestjs/common';
import { CreateInsurerVariantDto, UpdateInsurerVariantDto, BulkDeleteInsurerVariantDto } from '../dtos/insurer-vehicle-variant.dto';
import { firstValueFrom, Observable } from 'rxjs';
import type { ClientGrpc } from '@nestjs/microservices';
import { IInsurerVariantInterface } from '../interfaces/insurer-vehicle-variant.interface';

interface IMotorInsuranceServiceGrpc {
  CreateInsurerVariant(data: CreateInsurerVariantDto): Observable<IInsurerVariantInterface>;
  GetInsurerVariant(data: { id: string }): Observable<IInsurerVariantInterface>;
  ListInsurerVariants(pagination: {
    page: number;
    limit: number;
    searchTerm?: string;
    isActive?: boolean;
    gInsurerId?: string;
    mVariantId?: string;
    iModelId?: string;
    iFuelTypeId?: string;
    iBodyTypeId?: string;
    iBodyStyleId?: string;
    code?: string;
    name?: string;
    launchYear?: number;
    includeDeleted?: boolean;
    sortBy?: string;
    sortOrder?: 'asc' | 'desc';
    dropdown?: boolean;
  }): Observable<{
    items: IInsurerVariantInterface[];
    total?: number;
    totalItems?: number;
    currentPage: number;
    totalPages: number;
  }>;
  UpdateInsurerVariant(data: { id: string } & UpdateInsurerVariantDto): Observable<IInsurerVariantInterface>;
  DeleteInsurerVariant(data: { ids: string[] }): Observable<{}>;
}

@Injectable()
export class InsurerVariantService {
  private grpcService: IMotorInsuranceServiceGrpc;

  constructor(@Inject('MOTOR_INSURANCE') private readonly client: ClientGrpc) { }

  onModuleInit() {
    this.grpcService = this.client.getService<IMotorInsuranceServiceGrpc>('MotorInsuranceService');
  }

  async createInsurerVariant(dto: CreateInsurerVariantDto) {
    return await firstValueFrom(this.grpcService.CreateInsurerVariant(dto));
  }

  async getInsurerVariant(id: string) {
    return await firstValueFrom(this.grpcService.GetInsurerVariant({ id }));
  }

  async listInsurerVariant(
    pagination: {
      page: number;
      limit: number;
      searchTerm?: string;
      isActive?: boolean;
      gInsurerId?: string;
      mVariantId?: string;
      iModelId?: string;
      iFuelTypeId?: string;
      iBodyTypeId?: string;
      iBodyStyleId?: string;
      code?: string;
      name?: string;
      launchYear?: number;
      includeDeleted?: boolean;
    },
    sortBy: string = 'createdAt',
    sortOrder: 'asc' | 'desc' = 'desc',
    dropdown: boolean = false
  ): Promise<{
    items: IInsurerVariantInterface[];
    total: number;
    currentPage: number;
    totalPages: number;
    limit: number;
  }> {
    const { page, limit, ...filters } = pagination;
    const parsedPage = Number(page) || 1;
    const parsedLimit = Number(limit) || 10;
    const payload = {
      page : parsedPage,
      limit : parsedLimit,
      ...filters,
      sortBy,
      sortOrder,
      dropdown,
    };    

    const res: any = await firstValueFrom(this.grpcService.ListInsurerVariants(payload));

    const total = res.total ?? res.totalItems ?? res.items?.length ?? 0;

    return {
      items: res.items || [],
      total,
      currentPage: res.currentPage || page,
      totalPages: res.totalPages || Math.ceil(total / limit),
      limit,
    };
  }

  async updateInsurerVariant(dto: UpdateInsurerVariantDto & { id: string }) {
    return await firstValueFrom(this.grpcService.UpdateInsurerVariant(dto));
  }

  async deleteInsurerVariant(dto: BulkDeleteInsurerVariantDto) {
    return await firstValueFrom(
      this.grpcService.DeleteInsurerVariant({ ids: dto.ids })
    );
  }
}