import { Inject, Injectable } from '@nestjs/common';
import type { ClientGrpc } from '@nestjs/microservices';
import {
  CreateInsurerCityDto,
  DeleteCityDto,
  UpdateInsurerCityDto,
} from './dto/insurer-city.dto';
import { CityValue } from './interface/insurer-city.interface';
import { firstValueFrom, Observable } from 'rxjs';

interface IMotorInsuranceServiceGrpc {
  CreateInsurerCity(data: CreateInsurerCityDto, meta?: Record<string, any>): Observable<CityValue>;
  GetInsurerCity(data: { id: string, meta?: Record<string, any> }): Observable<CityValue>;
  ListInsurerCities(data: {
    page: number;
    limit: number;
    searchTerm?: string;
    active?: boolean;
    gInsurerId?: string;
    sortBy?: string;
    sortOrder?: string;
    dropdown?: boolean;
  }): Observable<{
    items: CityValue[];
    totalItems: number;
    currentPage: number;
    totalPages: number;
  }>;

  UpdateInsurerCity(
    data: { id: string, meta?: Record<string, any> } & UpdateInsurerCityDto,
  ): Observable<CityValue>;
  DeleteInsurerCity(data: { ids: string[], meta?: Record<string, any> }): Observable<{}>;
}

@Injectable()
export class InsurerCityService {
  private grpcService: IMotorInsuranceServiceGrpc;

  constructor(@Inject('MOTOR_INSURANCE') private readonly client: ClientGrpc) { }

  onModuleInit() {
    this.grpcService =
      this.client.getService<IMotorInsuranceServiceGrpc>('MotorInsuranceService');
  }

  async createInsurerCity(dto: CreateInsurerCityDto, meta?: Record<string, any>) {
    const payload = { ...dto, meta };
    return await firstValueFrom(this.grpcService.CreateInsurerCity(payload));
  }

  async getCity(id: string, meta?: Record<string, any>) {
    return await firstValueFrom(this.grpcService.GetInsurerCity({ id, meta }));
  }

  async listCity(
    pagination: {
      page: number;
      limit: number;
      searchTerm?: string;
      isActive?: boolean;
      gInsurerId?: string;
      iDistrictId?: string;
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

    const payload = {
      page,
      limit,
      ...filters,
      sortBy,
      sortOrder,
      searchTerm,
      dropdown,
    };
    const res: any = await firstValueFrom(
      this.grpcService.ListInsurerCities(payload),
    );

    const total = res.total ?? res.totalItems ?? res.items?.length ?? 0;

    return {
      items: res.items || [],
      total,
      currentPage: res.currentPage || page,
      totalPages: res.totalPages || Math.ceil(total / limit),
      limit,
    };
  }

  async updateCity(dto: UpdateInsurerCityDto & { id: string }, meta?: any) {
    return await firstValueFrom(this.grpcService.UpdateInsurerCity({ ...dto, meta }));
  }

  async deleteCity(dto: DeleteCityDto, meta?: Record<string, any>) {
    return await firstValueFrom(
      this.grpcService.DeleteInsurerCity({ ids: dto.ids, meta }),
    );
  }
}
