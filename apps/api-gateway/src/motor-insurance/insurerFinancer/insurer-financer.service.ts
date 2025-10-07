import { Inject, Injectable, OnModuleInit } from '@nestjs/common';
import { firstValueFrom, Observable } from 'rxjs';
import type { ClientGrpc } from '@nestjs/microservices';
import { InsurerFinancer } from '../interfaces/insurer-financer.interface';
import { CreateInsurerFinancerDto, UpdateInsurerFinancerDto } from '../dtos/insurer-financer.dto';

interface MotorInsFinancerGrpc {
  CreateInsFinancer(data: CreateInsurerFinancerDto): Observable<InsurerFinancer>;
  GetInsFinancer(data: { id: string }): Observable<InsurerFinancer>;
  ListInsFinancer(data: { page: number; limit: number }): Observable<{
    items: InsurerFinancer[];
    totalItems: number;
    currentPage: number;
    totalPages: number;
  }>;
  UpdateInsFinancer(data: { id: string } & UpdateInsurerFinancerDto): Observable<InsurerFinancer>;
  DeleteInsFinancer(data: { id: string }): Observable<{}>;
}

@Injectable()
export class InsurerFinancerService implements OnModuleInit {
  private grpcService: MotorInsFinancerGrpc;

  constructor(@Inject('MOTOR_INSURANCE') private readonly client: ClientGrpc) {}

  onModuleInit() {
    this.grpcService = this.client.getService<MotorInsFinancerGrpc>('MotorInsuranceService');
  }

  async createFinancer(dto: CreateInsurerFinancerDto) {
    return await firstValueFrom(this.grpcService.CreateInsFinancer(dto));
  }

  async findById(id: string) {
    return await firstValueFrom(this.grpcService.GetInsFinancer({ id }));
  }

  async update(dto: UpdateInsurerFinancerDto & { id: string }) {
    return await firstValueFrom(this.grpcService.UpdateInsFinancer(dto));
  }

  async list(pagination: { page: number; limit: number }) {
    const res = await firstValueFrom(this.grpcService.ListInsFinancer(pagination));
    return {
      items: res.items || [],
      total: res.totalItems || 0,
      currentPage: res.currentPage || pagination.page,
      totalPages: res.totalPages || 1,
    };
  }

  async delete(id: string) {
    return await firstValueFrom(this.grpcService.DeleteInsFinancer({ id }));
  }
}
