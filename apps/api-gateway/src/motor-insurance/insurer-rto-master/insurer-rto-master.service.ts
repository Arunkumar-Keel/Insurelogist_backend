import { Inject, Injectable, OnModuleInit } from '@nestjs/common';
import type { ClientGrpc } from '@nestjs/microservices';
import { firstValueFrom, Observable } from 'rxjs';
import { CreateInsurerRtoDto, IRtoPaginationFilters, UpdateInsurerRtoDto } from './dto/insurer-rto-master.dto';
import { InsurerRtoValueInterface } from './interface/insurer-rto-master.interface';

interface IMotorInsuranceServiceGrpc {
  CreateInsurerRto(data: CreateInsurerRtoDto,meta?: Record<string, any>): Observable<InsurerRtoValueInterface>;
  GetInsurerRto(data: { id: string ,meta?: Record<string, any>}): Observable<InsurerRtoValueInterface>;
  ListInsurerRtos(data: { page: number; limit: number ;   filters: Record<string, string>;}): Observable<{
    items: InsurerRtoValueInterface[];
    totalItems: number;
    currentPage: number;
    totalPages: number;
  }>;
  UpdateInsurerRto(data: { id: string,meta?: Record<string, any> } & UpdateInsurerRtoDto): Observable<InsurerRtoValueInterface>;
  DeleteInsurerRto(data: { ids: string[],meta?: Record<string, any> }): Observable<{}>;
}

@Injectable()
export class InsurerRtoMasterService implements OnModuleInit {
  private grpcService: IMotorInsuranceServiceGrpc;

  constructor(@Inject('MOTOR_INSURANCE') private readonly client: ClientGrpc) {}

  onModuleInit() {
    this.grpcService = this.client.getService<IMotorInsuranceServiceGrpc>('MotorInsuranceService');
  }

  async createRto(dto: CreateInsurerRtoDto,meta?: Record<string, any>) {
    return await firstValueFrom(this.grpcService.CreateInsurerRto(dto,meta));
  }

  async getRto(id: string,meta?: Record<string, any>) {
    return await firstValueFrom(this.grpcService.GetInsurerRto({ id ,meta}));
  }

  async listRto(pagination:IRtoPaginationFilters) {
      const filtersMap: Record<string, string> = {};

  if (pagination.searchTerm) filtersMap.searchTerm = pagination.searchTerm;
  if (pagination.sortBy) filtersMap.sortBy = pagination.sortBy;
  if (pagination.sortOrder) filtersMap.sortOrder = pagination.sortOrder;
  if (pagination.isActive !== undefined) filtersMap.active = String(pagination.isActive);
  if (pagination.deleted !== undefined) filtersMap.deleted = String(pagination.deleted);
  if (pagination.iCityId) filtersMap.iCityId = pagination.iCityId;
  if (pagination.iRtoRegionId) filtersMap.iRtoRegionId = pagination.iRtoRegionId;
  if(pagination.iRtoZoneId) filtersMap.iRtoZoneId = pagination.iRtoZoneId ;
  if (pagination.dropdown !== undefined) filtersMap.dropdown = String(pagination.dropdown);
  if (pagination.createdBy) filtersMap.createdBy = pagination.createdBy;
  if (pagination.updatedBy) filtersMap.updatedBy = pagination.updatedBy;
      
  const grpcPayload = {
    page: pagination.page || 1,
    limit: pagination.limit || 10,
    filters: filtersMap,
  };
    const res = await firstValueFrom(
      this.grpcService.ListInsurerRtos(grpcPayload),
    );

    return {
      items: res.items || [],
      total: res.totalItems || 0,
      currentPage:res.currentPage || pagination.page,
      totalPages: res.totalPages || 1,
    };
  }

  async updateRto(dto: UpdateInsurerRtoDto & { id: string },meta?: Record<string, any>) {
    return await firstValueFrom(this.grpcService.UpdateInsurerRto({...dto,meta}));
  }

  async bulkDeleteRto(ids: string[],meta?: Record<string, any>) {
    return await firstValueFrom(this.grpcService.DeleteInsurerRto({ ids ,meta}));
  }
}
