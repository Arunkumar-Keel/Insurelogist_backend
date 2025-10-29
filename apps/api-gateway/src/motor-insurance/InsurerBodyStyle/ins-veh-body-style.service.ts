import { Inject, Injectable, OnModuleInit } from '@nestjs/common';
import { firstValueFrom, Observable } from 'rxjs';
import type { ClientGrpc } from '@nestjs/microservices';
import { CreateInsVehBodyStyleDto, UpdateInsVehBodyStyleDto } from '../dtos/insurer-body-style.dto';
import { VehicleBodyStyleInterface } from '../interfaces/insuer-veh-body-style.interface';

interface InsVehBodyStyleGrpc {
  createInsVehBodyStyle(data: CreateInsVehBodyStyleDto): Observable<VehicleBodyStyleInterface>;
  getInsVehBodyStyle(data: { id: string }): Observable<VehicleBodyStyleInterface>;
  ListInsVehBodyStyles(data: { page: number; limit: number;   filters: Record<string, string>;
 }): Observable<{
    items: VehicleBodyStyleInterface[];
    totalItems: number;
    currentPage: number;
    totalPages: number;
  }>;
  updateInsVehBodyStyle(data: { id: string } & UpdateInsVehBodyStyleDto): Observable<VehicleBodyStyleInterface>;
  deleteInsVehBodyStyle(data:  { ids: string[]}): Observable<{}>;
}

@Injectable()
export class InsVehBodyStyleService implements OnModuleInit {
  private grpcService: InsVehBodyStyleGrpc;

  constructor(@Inject('MOTOR_INSURANCE') private readonly client: ClientGrpc) {}

  onModuleInit() {
    this.grpcService = this.client.getService<InsVehBodyStyleGrpc>('MotorInsuranceService');
  }

  async createInsVehBodyStyle(dto: CreateInsVehBodyStyleDto) {
    return await firstValueFrom(this.grpcService.createInsVehBodyStyle(dto));
  }

  async findById(id: string) {
    return await firstValueFrom(this.grpcService.getInsVehBodyStyle({ id }));
  }

  async update(dto: UpdateInsVehBodyStyleDto & { id: string }) {
    return await firstValueFrom(this.grpcService.updateInsVehBodyStyle(dto));
  }

  async list(pagination: any) {
      const filtersMap: Record<string, string> = {};
    
  if (pagination.searchTerm) filtersMap.searchTerm = pagination.searchTerm;
  if (pagination.sortBy) filtersMap.sortBy = pagination.sortBy;
  if (pagination.sortOrder) filtersMap.sortOrder = pagination.sortOrder;
  if (pagination.active !== undefined) filtersMap.active = String(pagination.active);
  if (pagination.deleted !== undefined) filtersMap.deleted = String(pagination.deleted);
  if (pagination.dropdown !== undefined) filtersMap.dropdown = String(pagination.dropdown);
  if (pagination.createdBy) filtersMap.createdBy = pagination.createdBy;
  if (pagination.updatedBy) filtersMap.updatedBy = pagination.updatedBy;

   const grpcPayload = {
    page: pagination.page || 1,
    limit: pagination.limit || 10,
    filters: filtersMap,
  };

    const res = await firstValueFrom(this.grpcService.ListInsVehBodyStyles(grpcPayload));
    return {
      items: res.items || [],
      total: res.totalItems || 0,
      currentPage: res.currentPage || pagination.page,
      totalPages: res.totalPages || 1,
    };
  }

  async delete(ids: string[]) {
    return await firstValueFrom(this.grpcService.deleteInsVehBodyStyle({ ids }));
  }
}
