import { Inject, Injectable, OnModuleInit } from '@nestjs/common';
import {
  CreateInsurerDistrictDto,
  DeleteInsurerDistrictDto,
  UpdateInsurerDistrictDto,
} from './dto/insurer-district.dto';
import { firstValueFrom, Observable } from 'rxjs';
import { InsurerDistrictValue } from './interface/insurer-district.interface';
import type { ClientGrpc } from '@nestjs/microservices';

interface IMotorInsuranceServiceGrpc {
  CreateInsurerDistrict(data: CreateInsurerDistrictDto,meta?: Record<string, any>): Observable<InsurerDistrictValue>;
  GetInsurerDistrict(data: { id: string,meta?: Record<string, any> }): Observable<InsurerDistrictValue>;
  ListInsurerDistricts(data: {
    page: number;
    limit: number;
    sortBy?: string;
    sortOrder?: 'asc' | 'desc';
    searchTerm?: string;
    dropdown?: boolean;
    countryId?: string;
    iStateId?: string;
  }): Observable<{
    items: InsurerDistrictValue[];
    total: number;
    currentPage: number;
    totalPages: number;
  }>;
  UpdateInsurerDistrict(data: { id: string,meta?: Record<string, any> } & UpdateInsurerDistrictDto): Observable<InsurerDistrictValue>;
  DeleteInsurerDistrict(data: { ids: string[],meta?: Record<string, any> }): Observable<{}>;
}

@Injectable()
export class InsurerDistrictService implements OnModuleInit {
  private grpcService: IMotorInsuranceServiceGrpc;

  constructor(@Inject('MOTOR_INSURANCE') private readonly client: ClientGrpc) {}

  onModuleInit() {
    this.grpcService = this.client.getService<IMotorInsuranceServiceGrpc>('MotorInsuranceService');
  }

  async createDistrict(dto: CreateInsurerDistrictDto,meta?: Record<string, any>) {
  const payload = { ...dto, meta };  
    return await firstValueFrom(this.grpcService.CreateInsurerDistrict(payload));
  }

  async getDistrict(id: string,meta?: Record<string, any>) {
    return await firstValueFrom(this.grpcService.GetInsurerDistrict({ id,meta }));
  }

  async listDistrict(
    pagination: {
      page: number;
      limit: number;
      countryId?: string;
      iStateId?: string;
    },
    sortBy: string = 'createdAt',
    sortOrder: 'asc' | 'desc' = 'desc',
    searchTerm?: string,
    dropdown: boolean = false,
  ): Promise<{
    items: any[];
    total: number;
    currentPage: number;
    totalPages: number;
    limit: number;
  }> {
    const { page, limit, ...filters } = pagination;
    const parsedPage = Number(page) || 1;
    const parsedLimit = Number(limit) || 10;

    const payload = {
      page: parsedPage,
      limit: parsedLimit,
      ...filters,
      sortBy,
      sortOrder,
      searchTerm,
      dropdown,
    };
    
    const res = await firstValueFrom(this.grpcService.ListInsurerDistricts(payload));
    const total = res?.total ?? res?.items?.length ?? 0;
    const effectiveLimit = parsedLimit === 0 ? total : parsedLimit;
    const effectivePage = parsedPage === 0 ? 1 : parsedPage;
    const totalPages = effectiveLimit > 0 ? Math.ceil(total / effectiveLimit) : 1;

    return {
      items: res.items || [],
      total,
      currentPage: effectivePage,
      totalPages,
      limit: effectiveLimit,
    };
  }

  async updateDistrict(dto: UpdateInsurerDistrictDto & { id: string },meta?: any) {
    return await firstValueFrom(this.grpcService.UpdateInsurerDistrict({ ...dto, meta }));
  }

  async deleteDistrict(dto: DeleteInsurerDistrictDto,meta?: Record<string, any>) {
    return await firstValueFrom(this.grpcService.DeleteInsurerDistrict({ ids: dto.ids,meta}));
  }
}
