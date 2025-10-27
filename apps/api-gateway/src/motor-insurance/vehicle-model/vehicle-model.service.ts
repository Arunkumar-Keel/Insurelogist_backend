import { Inject, Injectable, OnModuleInit } from '@nestjs/common';
import { firstValueFrom, Observable } from 'rxjs';
import type { ClientGrpc } from '@nestjs/microservices';
import { CreateInsurerModelDto, UpdateInsurerModelDto } from '../dtos/insurer-vehicle-model';
import { InsurerVehModelInterface } from '../interfaces/insurer-vehicle-model.interface';

interface InsVehModelGrpc {
  CreateInsVehModel(data: CreateInsurerModelDto): Observable<InsurerVehModelInterface>;
  GetInsVehModel(data: { id: string }): Observable<InsurerVehModelInterface>;
  ListInsModel(data: { page: number; limit: number, filters: Record<string, string>; }): Observable<{
    items: InsurerVehModelInterface[];
    totalItems: number;
    currentPage: number;
    totalPages: number;
  }>;
  UpdateInsVehModel(data: { id: string } & UpdateInsurerModelDto): Observable<InsurerVehModelInterface>;
  DeleteInsVehModel(data: { ids: string[] }): Observable<{ deleted: number; ids: string[] }>;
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
    const res = await firstValueFrom(this.grpcService.ListInsModel(grpcPayload));
    return {
      items: res.items || [],
      total: res.totalItems || 0,
      currentPage: res.currentPage || pagination.page,
      totalPages: res.totalPages || 1,
    };
  }

  async delete(ids: string[]) {
    return await firstValueFrom(this.grpcService.DeleteInsVehModel({ ids }));
  }
}
