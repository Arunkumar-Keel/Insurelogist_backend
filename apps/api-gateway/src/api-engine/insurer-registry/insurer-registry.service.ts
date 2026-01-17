import { firstValueFrom, Observable } from 'rxjs';
import { Inject, Injectable, OnModuleInit } from '@nestjs/common';
import type { ClientGrpc } from '@nestjs/microservices';
import { InsurerRegistryInterface } from '../interface/insurer-registry.interface';
import {
  CreateInsurerRegistryDto,
  DeleteInsurerRegistryDto,
  ListInsurerRegistryDto,
  UpdateInsurerRegistryDto,
} from '../dtos/insurer-rigistry.dto';

interface InsurerRegistryGrpc {
  CreateInsurerRegistry(
    data: CreateInsurerRegistryDto,
    meta?: Record<string, any>
  ): Observable<{insurer_registry?: InsurerRegistryInterface;
    insurerRegistry?: InsurerRegistryInterface;  }>;

  GetInsurerRegistry(data: {
    id: string;
    meta?: Record<string, any>
  }): Observable<{insurer_registry?: InsurerRegistryInterface;
    insurerRegistry?: InsurerRegistryInterface;  }>;

  ListInsurerRegistries(data: {
    page: number;
    limit: number;
    filters?: Record<string, string>;
  }): Observable<{
    insurerRegistries: InsurerRegistryInterface[];
    totalCount: number;
    page: number;
    pageSize: number;
  }>;

  UpdateInsurerRegistry(
    data: UpdateInsurerRegistryDto & { id: string ,meta?: Record<string, any>},
  ): Observable<{ insurer_registry?: InsurerRegistryInterface;
    insurerRegistry?: InsurerRegistryInterface;}>;

  DeleteInsurerRegistry(data: {
    ids: string[];
    meta?: Record<string, any>
  }): Observable<{
    success: boolean;
    deleted_count: number;
    failed_ids: string[];
  }>;
}

@Injectable()
export class InsurerRegistryService implements OnModuleInit {
  private grpcService: InsurerRegistryGrpc;

  constructor(@Inject('API_ENGINE') private readonly client: ClientGrpc) {}

  onModuleInit() {
    this.grpcService =
      this.client.getService<InsurerRegistryGrpc>('ApiEngineService');
  }

  async createInsurerRegistry(dto: CreateInsurerRegistryDto,meta?: Record<string, any>) {

    // Validate DTO structure
    if (!dto.products || !Array.isArray(dto.products) || dto.products.length === 0) {
      throw new Error('At least one product configuration is required');
    }

    const response = await firstValueFrom(
      this.grpcService.CreateInsurerRegistry(dto,meta),
    );
    const registry = response.insurer_registry || response.insurerRegistry;

    if (!response || !registry) {
      console.error('Client - Invalid response structure:', response);
      throw new Error('Invalid response from gRPC service');
    }

    return registry;
  }

  async getInsurerRegistry(id: string,meta?: Record<string, any>) {

    const response = await firstValueFrom(
      this.grpcService.GetInsurerRegistry({ id ,meta}),
    );
    const registry = response.insurer_registry || response.insurerRegistry;

    if (!response || !registry) {
      throw new Error('Invalid response structure from gRPC service');
    }

    return registry;
  }

  async updateInsurerRegistry(dto: UpdateInsurerRegistryDto & { id: string },meta?: Record<string, any>) {

    const response = await firstValueFrom(
      this.grpcService.UpdateInsurerRegistry({...dto,meta}),
    );
    const registry = response.insurer_registry || response.insurerRegistry;

    if (!response || !registry) {
      console.error('Client - Invalid response structure:', response);
      throw new Error('Invalid response from gRPC service');
    }

    return registry;
  }

  async listInsurerRegistries(pagination: ListInsurerRegistryDto) {

    const filtersMap: Record<string, string> = {};

    if (pagination.isActive !== undefined) {
      filtersMap.isActive = String(pagination.isActive);
    }

    if (pagination.gInsurerId) {
      filtersMap.gInsurerId = pagination.gInsurerId;
    }

    if (pagination.gLobId) {
      filtersMap.gLobId = pagination.gLobId;
    }

    if (pagination.gProductId) {
      filtersMap.gProductId = pagination.gProductId;
    }

    const grpcPayload = {
      page: pagination.page || 1,
      limit: pagination.limit || 10,
      filters: filtersMap,
    };

    try {
      const response = await firstValueFrom(
        this.grpcService.ListInsurerRegistries(grpcPayload),
      );

      if (!response) {
        console.warn('Client - Empty response from gRPC service');
        return {
          insurer_registries: [],
          total_count: 0,
          page: grpcPayload.page,
          page_size: 0,
        };
      }

      return {
        insurer_registries: response.insurerRegistries || [],
        total_count: response.totalCount || 0,
        page: response.page || grpcPayload.page,
        page_size: response.pageSize || 0,
      };
    } catch (error) {
      console.error('Client - List Error:', error);
      throw error;
    }
  }

  async deleteInsurerRegistries(dto: DeleteInsurerRegistryDto,meta?: Record<string, any>) {
    const response = await firstValueFrom(
      this.grpcService.DeleteInsurerRegistry({
        ids: dto.ids,
        meta
      }),
    );

    if (!response) {
      throw new Error('No response from gRPC service');
    }

    return {
      success: response.success,
      deletedCount: response.deleted_count,
      failedIds: response.failed_ids,
    };
  }
}