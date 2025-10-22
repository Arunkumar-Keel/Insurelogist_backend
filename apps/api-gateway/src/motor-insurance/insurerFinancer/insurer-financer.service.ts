import { Inject, Injectable, OnModuleInit } from '@nestjs/common';
import { firstValueFrom, Observable } from 'rxjs';
import type { ClientGrpc } from '@nestjs/microservices';
import { InsurerFinancer } from '../interfaces/insurer-financer.interface';
import { CreateInsurerFinancerDto, UpdateInsurerFinancerDto } from '../dtos/insurer-financer.dto';

interface MotorInsFinancerGrpc {
  CreateInsFinancer(data: CreateInsurerFinancerDto): Observable<InsurerFinancer>;
  GetInsFinancer(data: { id: string }): Observable<InsurerFinancer>;
  ListInsFinancer(data: { page: number; limit: number , filters: Record<string, string>;}): Observable<{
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
      const res = await firstValueFrom(this.grpcService.ListInsFinancer(grpcPayload));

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
