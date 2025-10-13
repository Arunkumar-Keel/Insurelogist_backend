import { Inject, Injectable, OnModuleInit } from '@nestjs/common';
import { firstValueFrom, Observable } from 'rxjs';
import type { ClientGrpc } from '@nestjs/microservices';
import { CreateInsurerModelDto, UpdateInsurerModelDto } from '../dtos/insurer-vehicle-model';
import { InsurerVehModelInterface } from '../interfaces/insurer-vehicle-model.interface';

interface InsVehModelGrpc {
  CreateInsVehModel(data: CreateInsurerModelDto): Observable<InsurerVehModelInterface>;
  GetInsVehModel(data: { id: string }): Observable<InsurerVehModelInterface>;
  ListInsModel(data: { page: number; limit: number }): Observable<{
    items: InsurerVehModelInterface[];
    totalItems: number;
    currentPage: number;
    totalPages: number;
  }>;
  UpdateInsVehModel(data: { id: string } & UpdateInsurerModelDto): Observable<InsurerVehModelInterface>;
  DeleteInsVehModel(data: { id: string }): Observable<{}>;
}

@Injectable()
export class InsVehModelService implements OnModuleInit {
  private grpcService: InsVehModelGrpc;

  constructor(@Inject('MOTOR_INSURANCE') private readonly client: ClientGrpc) {}

  onModuleInit() {
    this.grpcService = this.client.getService<InsVehModelGrpc>('MotorInsuranceService');
  }

  async createInsModel(dto: CreateInsurerModelDto) {
    return await firstValueFrom(this.grpcService.CreateInsVehModel(dto));
  }

  async findById(id: string) {
    return await firstValueFrom(this.grpcService.GetInsVehModel({ id }));
  }

  async update(dto: UpdateInsurerModelDto & { id: string }) {
    return await firstValueFrom(this.grpcService.UpdateInsVehModel(dto));
  }

  async list(pagination: { page: number; limit: number }) {
    const res = await firstValueFrom(this.grpcService.ListInsModel(pagination));
    return {
      items: res.items || [],
      total: res.totalItems || 0,
      currentPage: res.currentPage || pagination.page,
      totalPages: res.totalPages || 1,
    };
  }

  async delete(id: string) {
    return await firstValueFrom(this.grpcService.DeleteInsVehModel({ id }));
  }
}
