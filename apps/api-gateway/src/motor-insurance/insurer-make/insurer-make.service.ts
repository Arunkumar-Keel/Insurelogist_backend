import { Inject, Injectable, OnModuleInit } from '@nestjs/common';
import { firstValueFrom, Observable } from 'rxjs';
import type { ClientGrpc } from '@nestjs/microservices';
import { CreateInsurerMakeDto, UpdateInsurerMakeDto } from '../dtos/insurer-make.dto';
import { InsurerMakeInterface } from '../interfaces/insurer-make.interface';

interface InsMakeGrpc {
  CreateInsurerMake(data: CreateInsurerMakeDto,meta?: Record<string, any>): Observable<InsurerMakeInterface>;
  GetInsurerMake(data: { id: string,meta?: Record<string, any> }): Observable<InsurerMakeInterface>;
  ListInsurerMakes(data: { page: number; limit: number, filters: Record<string, string>; }): Observable<{
    items: InsurerMakeInterface[];
    totalItems: number;
    currentPage: number;
    totalPages: number;
  }>;
  UpdateInsurerMake(data: { id: string ,meta?: Record<string, any>} & UpdateInsurerMakeDto): Observable<InsurerMakeInterface>;
  DeleteInsurerMake(data: { ids: string[],meta?: Record<string, any> }): Observable<{ deleted: number; ids: string[] }>;
}

@Injectable()
export class InsMakeService implements OnModuleInit {
  private grpcService: InsMakeGrpc;

  constructor(@Inject('MOTOR_INSURANCE') private readonly client: ClientGrpc) {}

  onModuleInit() {
    this.grpcService = this.client.getService<InsMakeGrpc>('MotorInsuranceService');
  }

  async createInsMake(dto: CreateInsurerMakeDto,meta?: Record<string, any>) {
    const payload = { ...dto, meta };
    return await firstValueFrom(this.grpcService.CreateInsurerMake(payload));
  }

  async findById(id: string,meta?: Record<string, any>) {
    return await firstValueFrom(this.grpcService.GetInsurerMake({ id,meta }));
  }

  async update(dto: UpdateInsurerMakeDto & { id: string },meta?: Record<string, any>) {
     return await firstValueFrom(
    this.grpcService.UpdateInsurerMake({
      ...dto,
      meta,
    }),
  );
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
  page: pagination.page ?? 1,
  limit: pagination.limit ?? 10,
  filters: filtersMap,
};

    const res = await firstValueFrom(this.grpcService.ListInsurerMakes(grpcPayload));
    return {
      items: res.items || [],
      total: res.totalItems || 0,
      currentPage: res.currentPage || pagination.page,
      totalPages: res.totalPages || 1,
    };
  }

 async delete(ids: string[],meta?: Record<string, any>) {
    return await firstValueFrom(this.grpcService.DeleteInsurerMake({ ids,meta }));
  }
}
