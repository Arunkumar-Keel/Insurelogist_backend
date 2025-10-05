import { Inject, Injectable, OnModuleInit } from '@nestjs/common';
import { firstValueFrom, Observable } from 'rxjs';
import type { ClientGrpc } from '@nestjs/microservices';
import { CreateInsVehBodyStyleDto, UpdateInsVehBodySytleDto } from '../dtos/insurer-body-style.dto';
import { VehicleBodyStyleInterface } from '../interfaces/insuer-veh-body-style.interface';

interface InsVehBodyTypeGrpc {
  createInsVehBodyStyle(data: CreateInsVehBodyStyleDto): Observable<VehicleBodyStyleInterface>;
  getInsVehBodyStyle(data: { id: string }): Observable<VehicleBodyStyleInterface>;
  listInsVehBodyStyle(data: { page: number; limit: number }): Observable<{
    items: VehicleBodyStyleInterface[];
    totalItems: number;
    currentPage: number;
    totalPages: number;
  }>;
  updateInsVehBodyStyle(data: { id: string } & UpdateInsVehBodySytleDto): Observable<VehicleBodyStyleInterface>;
  deleteInsVehBodyStyle(data: { id: string }): Observable<{}>;
}

@Injectable()
export class InsVehBodyStyleService implements OnModuleInit {
  private grpcService: InsVehBodyTypeGrpc;

  constructor(@Inject('MOTOR_INSURANCE') private readonly client: ClientGrpc) {}

  onModuleInit() {
    this.grpcService = this.client.getService<InsVehBodyTypeGrpc>('MotorInsuranceService');
  }

  async createInsVehBodyStyle(dto: CreateInsVehBodyStyleDto) {
    return await firstValueFrom(this.grpcService.createInsVehBodyStyle(dto));
  }

  async findById(id: string) {
    return await firstValueFrom(this.grpcService.getInsVehBodyStyle({ id }));
  }

  async update(dto: UpdateInsVehBodySytleDto & { id: string }) {
    return await firstValueFrom(this.grpcService.updateInsVehBodyStyle(dto));
  }

  async list(pagination: { page: number; limit: number }) {
    const res = await firstValueFrom(this.grpcService.listInsVehBodyStyle(pagination));
    return {
      items: res.items || [],
      total: res.totalItems || 0,
      currentPage: res.currentPage || pagination.page,
      totalPages: res.totalPages || 1,
    };
  }

  async delete(id: string) {
    return await firstValueFrom(this.grpcService.deleteInsVehBodyStyle({ id }));
  }
}
