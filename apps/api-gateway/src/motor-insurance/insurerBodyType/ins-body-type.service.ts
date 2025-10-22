import { Inject, Injectable, OnModuleInit } from '@nestjs/common';
import { firstValueFrom, Observable } from 'rxjs';
import type { ClientGrpc } from '@nestjs/microservices';
import { VehicleBodyTypeInterface } from '../interfaces/insurer-vech-body-type.interface';
import { CreateInsVehBodyTypeDto, UpdateInsVehBodyTypeDto } from '../dtos/insurer-body-type.dto';

interface InsVehBodyTypeGrpc {
  createInsVehBodyType(data: CreateInsVehBodyTypeDto): Observable<VehicleBodyTypeInterface>;
  getInsVehBodyType(data: { id: string }): Observable<VehicleBodyTypeInterface>;
  listInsVehBodyType(data: { page: number; limit: number,  filters: Record<string, string>;  }): Observable<{
    items: VehicleBodyTypeInterface[];
    totalItems: number;
    currentPage: number;
    totalPages: number;
  }>;
  updateInsVehBodyType(data: { id: string } & UpdateInsVehBodyTypeDto): Observable<VehicleBodyTypeInterface>;
  deleteInsVehBodyType(data: { id: string }): Observable<{}>;
}

@Injectable()
export class InsVehBodyTypeService implements OnModuleInit {
  private grpcService: InsVehBodyTypeGrpc;

  constructor(@Inject('MOTOR_INSURANCE') private readonly client: ClientGrpc) {}

  onModuleInit() {
    this.grpcService = this.client.getService<InsVehBodyTypeGrpc>('MotorInsuranceService');
  }

  async createInsVehBodyType(dto: CreateInsVehBodyTypeDto) {
    return await firstValueFrom(this.grpcService.createInsVehBodyType(dto));
  }

  async findById(id: string) {
    return await firstValueFrom(this.grpcService.getInsVehBodyType({ id }));
  }

  async update(dto: UpdateInsVehBodyTypeDto & { id: string }) {
    return await firstValueFrom(this.grpcService.updateInsVehBodyType(dto));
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
    const res = await firstValueFrom(this.grpcService.listInsVehBodyType(grpcPayload));
    return {
      items: res.items || [],
      total: res.totalItems || 0,
      currentPage: res.currentPage || pagination.page,
      totalPages: res.totalPages || 1,
    };
  }

  async delete(id: string) {
    return await firstValueFrom(this.grpcService.deleteInsVehBodyType({ id }));
  }
}
