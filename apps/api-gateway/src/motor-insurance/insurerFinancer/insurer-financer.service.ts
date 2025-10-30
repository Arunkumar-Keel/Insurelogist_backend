import { Inject, Injectable, OnModuleInit } from '@nestjs/common';
import { firstValueFrom, Observable } from 'rxjs';
import type { ClientGrpc } from '@nestjs/microservices';
import { InsurerFinancer } from '../interfaces/insurer-financer.interface';
import { CreateInsurerFinancerDto, UpdateInsurerFinancerDto } from '../dtos/insurer-financer.dto';

interface MotorInsFinancerGrpc {
  CreateInsFinancer(data: CreateInsurerFinancerDto): Observable<InsurerFinancer>;
  GetInsFinancer(data: { id: string }): Observable<InsurerFinancer>;
  ListInsFinancers(data: { page: number; limit: number, filters: Record<string, string>; }): Observable<{
    items: InsurerFinancer[];
    totalItems: number;
    currentPage: number;
    totalPages: number;
  }>;
  UpdateInsFinancer(data: { id: string } & UpdateInsurerFinancerDto): Observable<InsurerFinancer>;
  DeleteInsFinancer(data: { ids: string[] }): Observable<{ deleted: number; ids: string[] }>;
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

async list(pagination: any) {
  const filterableFields = [
    'searchTerm',
    'sortBy',
    'sortOrder',
    'active',
    'dropdown',
    'createdBy',
    'updatedBy',
    'gInsurerId',
    'gFinancerId'
  ];

  const filters = filterableFields.reduce((acc, field) => {
    const value = pagination[field];
    if (value !== undefined && value !== null && value !== '') {
      acc[field] = typeof value === 'boolean' ? String(value) : value;
    }
    return acc;
  }, {} as Record<string, string>);

  const grpcPayload = {
    page: pagination.page || 1,
    limit: pagination.limit || 10,
    filters,
  };
  
  const res = await firstValueFrom(this.grpcService.ListInsFinancers(grpcPayload));

  return {
    items: res.items || [],
    total: res.totalItems || 0,
    currentPage: res.currentPage || pagination.page || 1,
    totalPages: res.totalPages || 1,
  };
}

  async delete(ids: string[]) {
    return await firstValueFrom(this.grpcService.DeleteInsFinancer({ ids }));
  }
}