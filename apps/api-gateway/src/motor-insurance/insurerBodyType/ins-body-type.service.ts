import { Inject, Injectable, OnModuleInit } from '@nestjs/common';
import { firstValueFrom, Observable } from 'rxjs';
import type { ClientGrpc } from '@nestjs/microservices';
import { VehicleBodyTypeInterface } from '../interfaces/insurer-vech-body-type.interface';
import { CreateInsVehBodyTypeDto, UpdateInsVehBodyTypeDto } from '../dtos/insurer-body-type.dto';

interface InsVehBodyTypeGrpc {
  createInsVehBodyType(data: CreateInsVehBodyTypeDto,meta?: Record<string, any>): Observable<VehicleBodyTypeInterface>;
  getInsVehBodyType(data: { id: string,meta?: Record<string, any> }): Observable<VehicleBodyTypeInterface>;
  ListInsVehBodyTypes(data: {
    page: number;
    limit: number;
    filters: Record<string, string>;
  }): Observable<{
    items: VehicleBodyTypeInterface[];
    totalItems: number;
    currentPage: number;
    totalPages: number;
  }>;
  UpdateInsVehBodyType(data: { id: string,meta?: Record<string, any> } & UpdateInsVehBodyTypeDto): Observable<VehicleBodyTypeInterface>;
  deleteInsVehBodyType(data: { ids: string[],meta?: Record<string, any>}): Observable<{}>;
}

@Injectable()
export class InsVehBodyTypeService implements OnModuleInit {
  private grpcService: InsVehBodyTypeGrpc;

  constructor(@Inject('MOTOR_INSURANCE') private readonly client: ClientGrpc) {}

  onModuleInit() {
    this.grpcService = this.client.getService<InsVehBodyTypeGrpc>('MotorInsuranceService');
  }

  async createInsVehBodyType(dto: CreateInsVehBodyTypeDto,meta?: Record<string, any>) {
        const payload = { ...dto, meta };  
    return await firstValueFrom(this.grpcService.createInsVehBodyType(payload));
  }

  async findById(id: string,meta?: Record<string, any>) {
    return await firstValueFrom(this.grpcService.getInsVehBodyType({ id,meta }));
  }

  async update(dto: UpdateInsVehBodyTypeDto & { id: string },meta?: any) {
    return await firstValueFrom(this.grpcService.UpdateInsVehBodyType({ ...dto, meta }));
  }

  async list(pagination: any) {
    const filters: Record<string, string> = {};

    if (pagination.searchTerm) filters.searchTerm = pagination.searchTerm;
    if (pagination.sortBy) filters.sortBy = pagination.sortBy;
    if (pagination.sortOrder) filters.sortOrder = pagination.sortOrder;
    if (pagination.active !== undefined) filters.active = String(pagination.active);
    if (pagination.deleted !== undefined) filters.deleted = String(pagination.deleted);
    if (pagination.dropdown !== undefined) filters.dropdown = String(pagination.dropdown);
    if (pagination.createdBy) filters.createdBy = pagination.createdBy;
    if (pagination.updatedBy) filters.updatedBy = pagination.updatedBy;

    const grpcPayload = {
      page: pagination.page || 1,
      limit: pagination.limit || 10,
      filters,
    };

    const res = await firstValueFrom(this.grpcService.ListInsVehBodyTypes(grpcPayload));

    return {
      items: res.items || [],
      total: res.totalItems || 0,
      currentPage: res.currentPage || pagination.page,
      totalPages: res.totalPages || 1,
    };
  }

  async delete(ids: string[],meta?: Record<string, any>) {
    return await firstValueFrom(this.grpcService.deleteInsVehBodyType({ ids,meta }));
  }
}
