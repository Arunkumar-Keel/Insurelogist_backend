import { Inject, Injectable, OnModuleInit } from '@nestjs/common';
import { firstValueFrom, Observable } from 'rxjs';
import type { ClientGrpc } from '@nestjs/microservices';
import { CreateInsurerModelDto, UpdateInsurerModelDto } from '../dtos/insurer-vehicle-model';
import { InsurerVehModelInterface } from '../interfaces/insurer-vehicle-model.interface';

interface InsVehModelGrpc {
  CreateInsurerModel(data: CreateInsurerModelDto, meta?: Record<string, any>): Observable<InsurerVehModelInterface>;
  GetInsurerModel(data: { id: string, meta?: Record<string, any> }): Observable<InsurerVehModelInterface>;
  ListInsurerModels(data: { page: number; limit: number, filters: Record<string, string>; }): Observable<{
    items: InsurerVehModelInterface[];
    totalItems: number;
    currentPage: number;
    totalPages: number;
  }>;
  UpdateInsurerModel(data: { id: string, meta?: Record<string, any> } & UpdateInsurerModelDto): Observable<InsurerVehModelInterface>;
  DeleteInsurerModel(data: { ids: string[], meta?: Record<string, any> }): Observable<{ deleted: number; ids: string[] }>;
}

@Injectable()
export class InsVehModelService implements OnModuleInit {
  private grpcService: InsVehModelGrpc;

  constructor(@Inject('MOTOR_INSURANCE') private readonly client: ClientGrpc) { }

  onModuleInit() {
    this.grpcService = this.client.getService<InsVehModelGrpc>('MotorInsuranceService');
  }

  async createInsModel(dto: CreateInsurerModelDto, meta?: Record<string, any>) {
    const payload = { ...dto, meta };
    return await firstValueFrom(this.grpcService.CreateInsurerModel(payload));
  }

  async findById(id: string, meta?: Record<string, any>) {
    return await firstValueFrom(this.grpcService.GetInsurerModel({ id, meta }));
  }

  async update(dto: UpdateInsurerModelDto & { id: string }, meta?: Record<string, any>) {
    return await firstValueFrom(this.grpcService.UpdateInsurerModel({ ...dto, meta }));
  }

  async list(pagination: any) {
    const filtersMap: Record<string, string> = {};
    if (pagination.searchTerm) filtersMap.searchTerm = pagination.searchTerm;
    if (pagination.sortBy) filtersMap.sortBy = pagination.sortBy;
    if (pagination.sortOrder) filtersMap.sortOrder = pagination.sortOrder;
    if (pagination.isActive !== undefined) filtersMap.isActive = String(pagination.isActive);
    if (pagination.deleted !== undefined) filtersMap.deleted = String(pagination.deleted);
    if (pagination.dropdown !== undefined) filtersMap.dropdown = String(pagination.dropdown);
    if (pagination.createdBy) filtersMap.createdBy = pagination.createdBy;
    if (pagination.updatedBy) filtersMap.updatedBy = pagination.updatedBy;
    if (pagination.gInsurerId) {
      filtersMap.gInsurerId = pagination.gInsurerId;
    }


    const grpcPayload = {
      page: pagination.page || 1,
      limit: pagination.limit || 10,
      filters: filtersMap,
    };
    const res = await firstValueFrom(this.grpcService.ListInsurerModels(grpcPayload));
    return {
      items: res.items || [],
      total: res.totalItems || 0,
      currentPage: res.currentPage || pagination.page,
      totalPages: res.totalPages || 1,
    };
  }

  async delete(ids: string[], meta?: Record<string, any>) {
    return await firstValueFrom(this.grpcService.DeleteInsurerModel({ ids, meta }));
  }
}
