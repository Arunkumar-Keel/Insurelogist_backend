import { Inject, Injectable, OnModuleInit } from '@nestjs/common';
import { firstValueFrom, Observable } from 'rxjs';
import type { ClientGrpc } from '@nestjs/microservices';
import { CreateInsurerMakeDto, UpdateInsurerMakeDto } from '../dtos/insurer-make.dto';
import { InsurerMakeInterface } from '../interfaces/insurer-make.interface';

interface InsMakeGrpc {
  CreateInsMake(data: CreateInsurerMakeDto): Observable<InsurerMakeInterface>;
  GetInsMake(data: { id: string }): Observable<InsurerMakeInterface>;
  ListInsMake(data: { page: number; limit: number }): Observable<{
    items: InsurerMakeInterface[];
    totalItems: number;
    currentPage: number;
    totalPages: number;
  }>;
  UpdateInsMake(data: { id: string } & UpdateInsurerMakeDto): Observable<InsurerMakeInterface>;
  DeleteInsMake(data: { id: string }): Observable<{}>;
}

@Injectable()
export class InsMakeService implements OnModuleInit {
  private grpcService: InsMakeGrpc;

  constructor(@Inject('MOTOR_INSURANCE') private readonly client: ClientGrpc) {}

  onModuleInit() {
    this.grpcService = this.client.getService<InsMakeGrpc>('MotorInsuranceService');
  }

  async createInsMake(dto: CreateInsurerMakeDto) {
    return await firstValueFrom(this.grpcService.CreateInsMake(dto));
  }

  async findById(id: string) {
    return await firstValueFrom(this.grpcService.GetInsMake({ id }));
  }

  async update(dto: UpdateInsurerMakeDto & { id: string }) {
    return await firstValueFrom(this.grpcService.UpdateInsMake(dto));
  }

  async list(pagination: { page: number; limit: number }) {
    const res = await firstValueFrom(this.grpcService.ListInsMake(pagination));
    return {
      items: res.items || [],
      total: res.totalItems || 0,
      currentPage: res.currentPage || pagination.page,
      totalPages: res.totalPages || 1,
    };
  }

  async delete(id: string) {
    return await firstValueFrom(this.grpcService.DeleteInsMake({ id }));
  }
}
