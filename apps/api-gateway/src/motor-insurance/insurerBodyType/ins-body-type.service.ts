import { Inject, Injectable, OnModuleInit } from '@nestjs/common';
import { firstValueFrom, Observable } from 'rxjs';
import type { ClientGrpc } from '@nestjs/microservices';
import { VehicleBodyTypeInterface } from '../interfaces/insurer-vech-body-type.interface';
import { CreateInsVehBodyTypeDto, UpdateInsVehBodyTypeDto } from '../dtos/insurer-body-type.dto';

interface InsVehBodyTypeGrpc {
  createInsVehBodyType(data: CreateInsVehBodyTypeDto): Observable<VehicleBodyTypeInterface>;
  getInsVehBodyType(data: { id: string }): Observable<VehicleBodyTypeInterface>;
  listInsVehBodyType(data: { page: number; limit: number }): Observable<{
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

  async list(pagination: { page: number; limit: number }) {
    const res = await firstValueFrom(this.grpcService.listInsVehBodyType(pagination));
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
