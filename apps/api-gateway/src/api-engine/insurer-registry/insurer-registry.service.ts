import { firstValueFrom, Observable } from 'rxjs';
import { Inject, OnModuleInit } from '@nestjs/common';
import type { ClientGrpc } from '@nestjs/microservices';

import { InsurerRegistryInterface } from '../interface/insurer-registry.interface';
import { CreateInsurerRegistryDto, DeleteInsurerRegistryDto, ListInsurerRegistryDto, UpdateInsurerRegistryDto } from '../dtos/insurer-rigistry.dto';

interface InsurerRegistryGrpc {
  CreateInsurerRegistry(
    data: CreateInsurerRegistryDto,
  ): Observable<InsurerRegistryInterface>;

  GetInsurerRegistry(data: { id: string }): Observable<InsurerRegistryInterface>;

  ListInsurerRegistries(data: {
    page: number;
    limit: number;
    filters: Record<string, string>;
  }): Observable<{
    items: InsurerRegistryInterface[];
    totalItems: number;
    currentPage: number;
    totalPages: number;
  }>;

  UpdateInsurerRegistry(
    data: UpdateInsurerRegistryDto & { id: string },
  ): Observable<InsurerRegistryInterface>;

  DeleteInsurerRegistry(
    data: DeleteInsurerRegistryDto,
  ): Observable<{
    success: boolean;
    deletedCount: number;
    failedIds: string[];
  }>;
}

export class InsurerRegistryService implements OnModuleInit {
  private grpcService: InsurerRegistryGrpc;

  constructor(@Inject('API_ENGINE') private readonly client: ClientGrpc) {}

  onModuleInit() {
    this.grpcService = this.client.getService<InsurerRegistryGrpc>('ApiEngineService');
  }

  async createInsurerRegistry(dto: CreateInsurerRegistryDto) {
    return await firstValueFrom(this.grpcService.CreateInsurerRegistry(dto));
  }

  async getInsurerRegistry(id: string) {
    return await firstValueFrom(this.grpcService.GetInsurerRegistry({ id }));
  }

  async updateInsurerRegistry(dto: UpdateInsurerRegistryDto & { id: string }) {
    return await firstValueFrom(this.grpcService.UpdateInsurerRegistry(dto));
  }

  async listInsurerRegistries(pagination: ListInsurerRegistryDto) {
    const filtersMap: Record<string, string> = {};

    if (pagination.isActive !== undefined)
      filtersMap.isActive = String(pagination.isActive);
    if (pagination.deleted !== undefined)
      filtersMap.deleted = String(pagination.deleted);

    const grpcPayload = {
      page: pagination.page || 1,
      limit: pagination.limit || 10,
      filters: filtersMap,
    };

    const res = await firstValueFrom(
      this.grpcService.ListInsurerRegistries(grpcPayload),
    );

    return {
      items: res.items,
      total: res.totalItems || res.items?.length,
      currentPage: res.currentPage || pagination.page,
      totalPages: res.totalPages || 1,
    };
  }

  async deleteInsurerRegistries(dto: DeleteInsurerRegistryDto) {
    return await firstValueFrom(this.grpcService.DeleteInsurerRegistry(dto));
  }
}
